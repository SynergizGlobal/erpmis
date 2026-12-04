package com.er.erbackend.rfi.controller;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.time.LocalDate;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;

import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.w3c.dom.Document;
import org.w3c.dom.NodeList;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.er.erbackend.rfi.constants.ESignStatus;
import com.er.erbackend.rfi.constants.EnumRfiStatus;
import com.er.erbackend.rfi.constants.InspectionSubmitResult;
import com.er.erbackend.rfi.dto.EnclosureFileDto;
import com.er.erbackend.rfi.dto.RFIInspectionAutofillDTO;
import com.er.erbackend.rfi.dto.RFIInspectionChecklistDTO;
import com.er.erbackend.rfi.dto.RFIInspectionRequestDTO;
import com.er.erbackend.rfi.dto.RfiInspectionDTO;
import com.er.erbackend.rfi.dto.SupportingDocDTO;
import com.er.erbackend.rfi.entity.EsignTransaction;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.entity.RFIInspectionDetails;
import com.er.erbackend.rfi.dto.SignedXmlResponse;
import com.er.erbackend.rfi.repository.EsignTransactionRepository;
import com.er.erbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.er.erbackend.rfi.repository.RFIRepository;
import com.er.erbackend.rfi.service.EsignService;
import com.er.erbackend.rfi.service.InspectionService;
import com.er.erbackend.rfi.service.RFIChecklistDescriptionService;
import com.er.erbackend.rfi.service.RFIEnclosureService;
import com.er.erbackend.rfi.service.RFIInspectionChecklistService;

import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpSession;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import java.nio.file.StandardCopyOption;
import org.apache.pdfbox.io.IOUtils;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = {
	    "http://localhost:3000",
	    "https://pmis-clfprojects-er.org/erpmis",
	    "https://es-staging.cdac.in"
	})
public class InspectionController {

	private final InspectionService inspectionService;
	private final RFIEnclosureService rfiEnclosureService;
	private final RFIInspectionChecklistService checklistService;
	private final RFIChecklistDescriptionService checklistDescriptionService;
	private final RFIInspectionDetailsRepository inspectionRepository;
	private final RFIRepository rfiRepository;
	private final EsignTransactionRepository esignTransactionRepository;


	private final EsignService esignService;

	@Value("${rfi.pdf.storage-path}")
	private String pdfStoragePath;

	@Value("${rfi.dsc.storage-path}")
	private String dscStoragePath;

	@Value("${supporting.docs.upload-dir}")
	private String supportingDocsUploadDir;

	@Value("${rfi.attachments.upload-dir}")
	private String attachmentFileUploadDir;

	@Value("${file.site.test.dir}")
	private String rfiTestReportUploadDir;


	@GetMapping("/rfi/inspection/{id}")
	public ResponseEntity<RfiInspectionDTO> getInspectionData(@PathVariable Long id) {
		return ResponseEntity.ok(inspectionService.getById(id));
	}

	@PostMapping(
	        value = "/rfi/saveDraft",
	        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
	)
	public ResponseEntity<Long> saveDraftInspection(
	        HttpSession session,
	        @RequestPart("data") String dataJson,
	        @RequestPart(value = "selfie", required = false) MultipartFile selfie,
	        @RequestPart(value = "testReport", required = false) MultipartFile testDocument,
	        @RequestPart(value = "supportingFiles", required = false) List<MultipartFile> supportingFiles) {

	    try {

	        ObjectMapper objectMapper = new ObjectMapper();

	        RFIInspectionRequestDTO dto =
	                objectMapper.readValue(
	                        dataJson,
	                        RFIInspectionRequestDTO.class
	                );

	        String uploadedBy = dto.getUploadedBy();

	        if (uploadedBy == null || uploadedBy.isBlank()) {
	            return ResponseEntity
	                    .badRequest()
	                    .body(null);
	        }

	        if (!"CON".equalsIgnoreCase(uploadedBy)
	                && !"ENGG".equalsIgnoreCase(uploadedBy)) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(null);
	        }

	        Long inspectionId =
	                inspectionService.startInspection(
	                        dto,
	                        selfie,
	                        testDocument,
	                        supportingFiles,
	                        uploadedBy
	                );

	        return ResponseEntity.ok(inspectionId);

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(HttpStatus.BAD_REQUEST)
	                .body(null);
	    }
	}




	@PostMapping(
	        value = "/rfi/finalSubmit",
	        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
	)
	public ResponseEntity<String> finalSubmitInspection(
	        HttpSession session,
	        @RequestPart("data") String dataJson,
	        @RequestPart(value = "selfie", required = false) MultipartFile selfie,
	        @RequestPart(value = "testReport", required = false) MultipartFile testDocument,
	        @RequestPart(value = "supportingFiles", required = false) List<MultipartFile> supportingFiles) {

	    String userName = (String) session.getAttribute("userName");
	    String userId = (String) session.getAttribute("userId");

	    try {

	        ObjectMapper objectMapper = new ObjectMapper();

	        RFIInspectionRequestDTO dto =
	                objectMapper.readValue(
	                        dataJson,
	                        RFIInspectionRequestDTO.class
	                );

	        String uploadedBy = dto.getUploadedBy();

	        if (uploadedBy == null || uploadedBy.isBlank()) {
	            return ResponseEntity
	                    .badRequest()
	                    .body("UploadedBy is required.");
	        }

	        if (!"CON".equalsIgnoreCase(uploadedBy)
	                && !"ENGG".equalsIgnoreCase(uploadedBy)) {

	            return ResponseEntity
	                    .badRequest()
	                    .body("Invalid uploadedBy value.");
	        }

	        // Contractor must have uploaded at least one site image/video.
	        if ("CON".equalsIgnoreCase(uploadedBy)
	                && !contractorHasSiteMedia(dto.getRfiId())) {

	            return ResponseEntity
	                    .badRequest()
	                    .body("Site image/video is compulsory. "
	                            + "Please upload at least one site image or video before submitting.");
	        }

	        InspectionSubmitResult result =
	                inspectionService.finalizeInspection(
	                        dto,
	                        selfie,
	                        testDocument,
	                        supportingFiles,
	                        uploadedBy,
	                        userName,
	                        userId
	                );

	        switch (result) {

	            case ENGINEER_SUCCESS:
	                return ResponseEntity.ok(
	                        "Inspection Submitted."
	                );

	            case CONTRACTOR_SUCCESS:
	                return ResponseEntity.ok(
	                        "Inspection Submitted."
	                );

	            default:
	                return ResponseEntity.ok(
	                        "RFI Submission Failed..!"
	                );
	        }

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(HttpStatus.BAD_REQUEST)
	                .body("Error: " + e.getMessage());
	    }
	}

	// ---------------------------------------------------------------
	// SITE IMAGE / VIDEO HELPERS
	// ---------------------------------------------------------------

	private static final long MAX_SITE_MEDIA_BYTES = 100L * 1024 * 1024; // 100 MB per file
	private static final java.util.Set<String> SITE_MEDIA_EXTENSIONS = java.util.Set.of(
			"jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "heif",
			"mp4", "mov", "webm", "mkv", "avi", "3gp");

	/** Returns null if the file is an acceptable image/video, otherwise the error message. */
	private String validateSiteMedia(MultipartFile file) {
		if (file == null || file.isEmpty()) {
			return "Please select an image or video to upload.";
		}
		if (file.getSize() > MAX_SITE_MEDIA_BYTES) {
			return "File is too large. Maximum allowed size is 100 MB.";
		}
		String type = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
		String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
		String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1) : "";

		boolean typeOk = type.startsWith("image/") || type.startsWith("video/");
		boolean extOk = SITE_MEDIA_EXTENSIONS.contains(ext);
		if (!typeOk || !extOk) {
			return "Only image or video files are allowed.";
		}
		return null;
	}

	/** True if the contractor has at least one site image/video saved for this RFI. */
	private boolean contractorHasSiteMedia(Long rfiId) {
		if (rfiId == null) {
			return false;
		}
		List<RFIInspectionDetails> rows = inspectionRepository.findAllByRfiId(rfiId);
		for (RFIInspectionDetails row : rows) {
			if (row.getUploadedBy() != null
					&& "CON".equalsIgnoreCase(row.getUploadedBy().trim())
					&& row.getSiteImage() != null
					&& !row.getSiteImage().trim().isEmpty()) {
				return true;
			}
		}
		return false;
	}

	@PostMapping(
		    value = "/rfi/inspection/uploadSiteImage",
		    consumes = MediaType.MULTIPART_FORM_DATA_VALUE
		)
		public ResponseEntity<String> uploadSiteImage(
		        @RequestPart("siteImage") MultipartFile siteImage,
		        @RequestParam("RfiId") Long rfiId,
		        @RequestParam("uploadedBy") String uploadedBy,
		        HttpSession session) {

		    String mediaError = validateSiteMedia(siteImage);
		    if (mediaError != null) {
		        return ResponseEntity.badRequest().body(mediaError);
		    }

		    try {
		        String message = inspectionService.UploadSiteImage(
		                siteImage,
		                rfiId,
		                uploadedBy
		        );

		        return ResponseEntity.ok(message);

		    } catch (Exception e) {
		        e.printStackTrace();

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body("Error uploading site image: " + e.getMessage());
		    }
		}

	@PostMapping("/rfi/delete-site-img")
	public ResponseEntity<String> deleteSiteImg(
			@RequestParam long rfiId,
			@RequestParam String img,
			@RequestParam String uploadedBy) {

		String msg = inspectionService.deleteSiteImgage(rfiId, img, uploadedBy);
		return ResponseEntity.ok(msg);
	}


	@GetMapping("/rfi/inspections/{rfiId}")
	public ResponseEntity<?> getInspectionByRfiId(@PathVariable Long rfiId, HttpSession session) {
		String deptFk = (String) session.getAttribute("departmentFk");
		if (deptFk == null || deptFk.isEmpty()) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Department not found in session");
		}

		try {
			List<RFIInspectionRequestDTO> inspections = inspectionService.getInspectionsByRfiId(rfiId, deptFk);
			return ResponseEntity.ok(inspections);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to fetch inspection: " + e.getMessage());
		}
	}

//	@GetMapping("/rfi/supporting-docs/{fileName:.+}")
//	public ResponseEntity<Resource> getSupportingDoc(@PathVariable String fileName) {
//		try {
//			// Decode URL-encoded file name (spaces, parentheses, etc.)
//			fileName = java.net.URLDecoder.decode(fileName, StandardCharsets.UTF_8);
//
//			// Build absolute file path
//			Path filePath = Paths.get(supportingDocsUploadDir).resolve(fileName).normalize();
//
//			// Check if file exists
//			if (!Files.exists(filePath) || !Files.isReadable(filePath)) {
//				System.out.println("File not found: " + filePath);
//				return ResponseEntity.notFound().build();
//			}
//
//			Resource resource = new UrlResource(filePath.toUri());
//
//			String contentType = Files.probeContentType(filePath);
//			if (contentType == null)
//				contentType = "application/octet-stream";
//
//			return ResponseEntity.ok().contentType(MediaType.parseMediaType(contentType))
//					.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"").body(resource);
//
//		} catch (Exception e) {
//			e.printStackTrace();
//			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
//		}
//	}



	@GetMapping("/rfi/supporting-docs")
	public ResponseEntity<Resource> getSupportingDoc(@RequestParam String fileName) {

	    try {
	        // Decode filename
	        fileName = java.net.URLDecoder.decode(fileName, StandardCharsets.UTF_8);

	        Path filePath = Paths.get(supportingDocsUploadDir)
	                .resolve(fileName)
	                .normalize();

	        System.out.println("Resolved file path: " + filePath.toAbsolutePath());

	        if (!Files.exists(filePath) || !Files.isReadable(filePath)) {
	            return ResponseEntity.notFound().build();
	        }

	        Resource resource = new UrlResource(filePath.toUri());

	        String contentType = Files.probeContentType(filePath);
	        if (contentType == null) {
	            contentType = "application/octet-stream";
	        }

	        return ResponseEntity.ok()
	                .contentType(MediaType.parseMediaType(contentType))
	                .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        "inline; filename*=UTF-8''" + URLEncoder.encode(fileName, StandardCharsets.UTF_8)
	                )
	                .body(resource);

	    } catch (Exception e) {
	        e.printStackTrace();
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
	    }
	}


	@GetMapping("/rfi/attachments")
	public ResponseEntity<Resource> getAttachmentFile(@RequestParam String fileName) {

	    try {
	        // Decode filename
	        fileName = java.net.URLDecoder.decode(fileName, StandardCharsets.UTF_8);

	        Path filePath = Paths.get(attachmentFileUploadDir)
	                .resolve(fileName)
	                .normalize();

	        System.out.println("Resolved file path: " + filePath.toAbsolutePath());

	        if (!Files.exists(filePath) || !Files.isReadable(filePath)) {
	            return ResponseEntity.notFound().build();
	        }

	        Resource resource = new UrlResource(filePath.toUri());

	        String contentType = Files.probeContentType(filePath);
	        if (contentType == null) {
	            contentType = "application/octet-stream";
	        }

	        return ResponseEntity.ok()
	                .contentType(MediaType.parseMediaType(contentType))
	                .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        "inline; filename*=UTF-8''" + URLEncoder.encode(fileName, StandardCharsets.UTF_8)
	                )
	                .body(resource);

	    } catch (Exception e) {
	        e.printStackTrace();
	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
	    }
	}

	@GetMapping("/rfi/supporting-doc/download")
	public ResponseEntity<Resource> downloadSupportingDoc(@RequestParam Long rfiId, @RequestParam String fileName) {

		try {
			String basePath = supportingDocsUploadDir; // from your config
			Path filePath = Paths.get(basePath).resolve(fileName).normalize();

			if (!Files.exists(filePath)) {
				return ResponseEntity.notFound().build();
			}

			Resource resource = new UrlResource(filePath.toUri());

			return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM)
					.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
					.body(resource);

		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
		}
	}

	@GetMapping("/rfi/supporting-files/{rfiId}")
	public ResponseEntity<?> getSupportingFilesByRfiId(@PathVariable Long rfiId) {
		try {
			List<SupportingDocDTO> files = inspectionService.getSupportingFilesByRfiId(rfiId);
			return ResponseEntity.ok(files);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to fetch supporting files: " + e.getMessage());
		}
	}

	@DeleteMapping("/rfi/inspection/{rfiId}/supporting-doc")
	public ResponseEntity<String> removeSupportingDoc(@PathVariable Long rfiId, @RequestParam String fileName) {
		try {
			boolean removed = inspectionService.removeSupportingFileByRfiId(rfiId, fileName);
			if (removed) {
				return ResponseEntity.ok("Supporting document removed successfully.");
			} else {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).body("File not found or already removed.");
			}
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
					.body("Failed to remove supporting document: " + e.getMessage());
		}
	}

//	@GetMapping("/inspections/{rfiId}")
//	public ResponseEntity<?> getInspectionByRfiId(@PathVariable Long rfiId) {
//	    try {
//	        List<RFIInspectionDetails> inspections = inspectionRepository.findInspectionsByRfiId(rfiId);
//
//	        if (inspections.isEmpty()) {
//	            return ResponseEntity.ok(Collections.emptyList());
//	        }
//	        return ResponseEntity.ok(inspections);
//	    } catch (Exception e) {
//	        e.printStackTrace();
//	        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
//	                .body("Failed to fetch inspection: " + e.getMessage());
//	    }
//	}

	@PostMapping("/rfi/upload")
	public ResponseEntity<String> uploadEnclosure(
	        @RequestParam("rfiId") Long rfiId,
	        @RequestParam("enclosureName") String enclosureName,
	        @RequestParam("file") MultipartFile file,
	        @RequestParam(value = "rfiDescription", required = false) String description,
	        @RequestParam("uploadedBy") String uploadedBy,
	        HttpSession session) {

	    try {

	        String savedFileName =
	                rfiEnclosureService.uploadEnclosureFile(
	                        rfiId,
	                        uploadedBy,
	                        enclosureName,
	                        file,
	                        description
	                );

	        return ResponseEntity.ok(
	                "Uploaded successfully as: " + savedFileName
	        );

	    } catch (IllegalArgumentException e) {

	        return ResponseEntity
	                .badRequest()
	                .body(e.getMessage());

	    } catch (RuntimeException e) {

	        return ResponseEntity
	                .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body("Upload failed: " + e.getMessage());
	    }
	}

	@GetMapping("/rfi/enclosures/{rfiId}")
	public ResponseEntity<List<EnclosureFileDto>> getEnclosures(@PathVariable Long rfiId) {

		List<EnclosureFileDto> result = rfiEnclosureService.getEnclosures(rfiId);

		return ResponseEntity.ok(result);
	}



	@DeleteMapping("/rfi/enclosure/files")
	public ResponseEntity<String> deleteSingleFile(
	        @RequestParam("enclosureUploadedFileId") Long enclosureUploadedFileId,
	        @RequestParam("uploadedBy") String uploadedBy) {

	    try {

	        rfiEnclosureService.deleteSingleFile(
	                enclosureUploadedFileId,
	                uploadedBy
	        );

	        return ResponseEntity.ok(
	                "File deleted successfully"
	        );

	    } catch (SecurityException e) {

	        return ResponseEntity
	                .status(HttpStatus.FORBIDDEN)
	                .body(e.getMessage());

	    } catch (IllegalArgumentException e) {

	        return ResponseEntity
	                .badRequest()
	                .body(e.getMessage());

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body("File delete failed");
	    }
	}




	@GetMapping("/rfi/autofill/{rfiId}")
	public ResponseEntity<RFIInspectionAutofillDTO> getAutofillDetails(@PathVariable Long rfiId) {
		RFIInspectionAutofillDTO dto = rfiEnclosureService.getAutofillData(rfiId);
		return ResponseEntity.ok(dto);
	}

	@PostMapping(
		    value = "/rfi/saveChecklist",
		    consumes = MediaType.MULTIPART_FORM_DATA_VALUE
		)
		public ResponseEntity<String> saveChecklist(
		        @RequestPart("data") String checklistJson) {

		    try {

		        ObjectMapper mapper = new ObjectMapper();

		        RFIInspectionChecklistDTO dto =
		                mapper.readValue(
		                        checklistJson,
		                        RFIInspectionChecklistDTO.class
		                );

		        checklistService.saveChecklistWithFiles(dto);

		        return ResponseEntity.ok(
		                "Checklist saved successfully"
		        );

		    } catch (Exception e) {

		        return ResponseEntity
		                .status(HttpStatus.INTERNAL_SERVER_ERROR)
		                .body(
		                        "Failed to save checklist: " +
		                        e.getMessage()
		                );
		    }
		}

	@GetMapping("/rfi/downloadSiteImagesPdf")
	public ResponseEntity<byte[]> downloadSiteImagesPdf(@RequestParam Long id, @RequestParam String uploadedBy)
			throws IOException {

		return inspectionService.generateSiteImagesPdf(id, uploadedBy);
	}

	@GetMapping("/rfi/getChecklist")
	public ResponseEntity<RFIInspectionChecklistDTO> getChecklist(@RequestParam("rfiId") Long rfiId,
			@RequestParam("enclosureName") String enclosureName) {

		try {
			RFIInspectionChecklistDTO dto = checklistService.getChecklist(rfiId, enclosureName);

			return ResponseEntity.ok(dto);
		} catch (EntityNotFoundException ex) {

			return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
		} catch (Exception ex) {
			ex.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
		}
	}

	@GetMapping("/rfi/DownloadPrev")
	public ResponseEntity<Resource> serveFile(@RequestParam String filepath) throws IOException {
		String decodedPath = URLDecoder.decode(filepath, StandardCharsets.UTF_8);
		Path file = Paths.get(decodedPath.replace("\\", File.separator).replace("/", File.separator));

		if (!Files.exists(file) || !Files.isReadable(file)) {
			return ResponseEntity.notFound().build();
		}

		Resource resource = new UrlResource(file.toUri());
		String contentType = Files.probeContentType(file);
		if (contentType == null) {
			contentType = "application/octet-stream";
		}

		String originalFilename = file.getFileName().toString();
		String cleanFilename = originalFilename.contains("_")
				? originalFilename.substring(originalFilename.indexOf("_") + 1)
				: originalFilename;

		return ResponseEntity.ok().contentType(MediaType.parseMediaType(contentType))
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + cleanFilename + "\"")
				.body(resource);
	}

	@GetMapping("/rfi/open")
	public List<String> getOpenEnclosers() {
		return checklistDescriptionService.getUniqueOpenEnclosers();
	}

	@GetMapping("/rfi/checklistDescription")
	public List<String> getChecklistDescription(@RequestParam(name = "enclosureName") String enclosureName) {
		return checklistDescriptionService.getChecklistDescription(enclosureName);
	}

	public String saveFilePostTestResult(Long rfiId, String testType, MultipartFile file) {
		try {
			Path uploadDir = Paths.get(rfiTestReportUploadDir).toAbsolutePath().normalize();
			Files.createDirectories(uploadDir);

			String fileName ="RFI_"+rfiId+"_"+"PostTestReport_"+testType+"_"+ System.currentTimeMillis()+".pdf";

			Path filePath = uploadDir.resolve(fileName).normalize();

			file.transferTo(filePath.toFile());

			return filePath.toString();

		} catch (IOException e) {
			throw new RuntimeException("? Failed to store file: " + e.getMessage(), e);
		}
	}

	@Transactional
	@PostMapping("/rfi/uploadPostTestReport")
	public ResponseEntity<String> uploadPostTestReport(
	        @RequestParam("rfiId") Long rfiId,
	        @RequestParam("testType") String testType,
	        @RequestParam("file") MultipartFile file,
	        HttpSession session) {

	    try {

	        // =========================================================
	        // FIND RFI
	        // =========================================================

	        Optional<RFI> rfiOpt =
	                rfiRepository.findById(rfiId);

	        if (rfiOpt.isEmpty()) {

	            return ResponseEntity
	                    .badRequest()
	                    .body("RFI NOT FOUND!");
	        }

	        RFI rfi = rfiOpt.get();


	        // =========================================================
	        // CHECK TRANSACTION ID
	        // =========================================================

	        String txnId =
	                rfi.getTxn_id();

	        if (txnId == null || txnId.isBlank()) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(
	                            "Txn Id not found! to Fetch Signed PDF!"
	                    );
	        }


	        // =========================================================
	        // GET DEPARTMENT
	        // =========================================================

	        String department =
	                (String) session.getAttribute("departmentFk");


	        // =========================================================
	        // GET E-SIGNED PDF
	        // =========================================================

	        String fileName = "";

	        if (rfi.getESignedFilePath() != null
	                && !rfi.getESignedFilePath().isBlank()) {

	            fileName =
	                    rfi.getESignedFilePath();

	        } else {

	            return ResponseEntity
	                    .badRequest()
	                    .body(
	                            "Esigned Pdf not found, please check!"
	                    );
	        }


	        // =========================================================
	        // GET SERVER PDF
	        // =========================================================

	        String serverPdfPath =
	                Paths.get(
	                        pdfStoragePath,
	                        fileName
	                ).toString();

	        File conEngSignedPdf =
	                new File(serverPdfPath);

	        if (!conEngSignedPdf.exists()) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(
	                            "Server PDF not found at: "
	                                    + conEngSignedPdf.getAbsolutePath()
	                    );
	        }


	        // =========================================================
	        // GET LATEST INSPECTION
	        // =========================================================

	        Optional<RFIInspectionDetails> latest =
	                inspectionRepository
	                        .findTopByRfi_IdOrderByIdDesc(rfiId);

	        if (latest.isEmpty()) {

	            return ResponseEntity
	                    .status(HttpStatus.NOT_FOUND)
	                    .body(
	                            "RFI Inspection not found."
	                    );
	        }

	        RFIInspectionDetails inspection =
	                latest.get();


	        // =========================================================
	        // GET INSPECTION DETAILS BASED ON DEPARTMENT
	        // =========================================================

	        Optional<RFIInspectionDetails> inspectionDetails =
	                (department != null
	                        && department.equalsIgnoreCase("engg"))

	                        ? inspectionRepository
	                                .findByRfiIdAndUploadedBy(
	                                        rfiId,
	                                        "Engg"
	                                )

	                        : inspectionRepository
	                                .findByRfiIdAndUploadedBy(
	                                        rfiId,
	                                        "Con"
	                                );

	        if (inspectionDetails.isEmpty()) {

	            return ResponseEntity
	                    .status(HttpStatus.NOT_FOUND)
	                    .body(
	                            "No inspection details found for department: "
	                                    + department
	                    );
	        }

	        RFIInspectionDetails inspDet =
	                inspectionDetails.get();


	        // =========================================================
	        // CHECK RFI STATUS
	        // =========================================================

	        if (inspection.getRfi().getStatus()
	                != EnumRfiStatus.INSPECTION_DONE) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(
	                            "RFI not closed yet. "
	                                    + "Upload only allowed after closure."
	                    );
	        }


	        // =========================================================
	        // CHECK 15-DAY UPLOAD LIMIT
	        // =========================================================

	        LocalDate closedDate =
	                inspection.getRfi().getClosedDate();

	        if (closedDate != null
	                && closedDate
	                        .plusDays(15)
	                        .isBefore(LocalDate.now())) {

	            return ResponseEntity
	                    .status(HttpStatus.FORBIDDEN)
	                    .body(
	                            "Upload time expired. "
	                                    + "Allowed only within 15 days of closure."
	                    );
	        }


	        // =========================================================
	        // SAVE POST TEST RESULT
	        // =========================================================

	        if (file == null || file.isEmpty()) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(
	                            "Post test report file is required."
	                    );
	        }

	        String testResultFilePath =
	                saveFilePostTestResult(
	                        rfiId,
	                        testType,
	                        file
	                );

	        File uploadedFile =
	                new File(testResultFilePath);

	        if (!uploadedFile.exists()) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(
	                            "Uploaded file not found after saving: "
	                                    + uploadedFile.getAbsolutePath()
	                    );
	        }


	        // =========================================================
	        // CREATE TEMP MERGED PDF
	        // =========================================================

	        Path tempMerged =
	                Files.createTempFile(
	                        "merged_",
	                        ".pdf"
	                );


	        // =========================================================
	        // MERGE PDFs
	        //
	        // PDFBox 3.0.5
	        // =========================================================

	        PDFMergerUtility merger =
	                new PDFMergerUtility();

	        merger.addSource(
	                conEngSignedPdf
	        );

	        merger.addSource(
	                uploadedFile
	        );

	        merger.setDestinationFileName(
	                tempMerged.toString()
	        );

	        merger.mergeDocuments(
	                IOUtils.createMemoryOnlyStreamCache()
	        );


	        // =========================================================
	        // UPDATE INSPECTION DETAILS
	        // =========================================================

	        inspDet.setPostTestType(
	                testType
	        );

	        inspDet.setPostTestReportPath(
	                testResultFilePath
	        );

	        inspectionRepository.save(
	                inspDet
	        );


	        // =========================================================
	        // REPLACE ORIGINAL PDF
	        // =========================================================

	        Files.move(
	                tempMerged,
	                conEngSignedPdf.toPath(),
	                StandardCopyOption.REPLACE_EXISTING
	        );


	        // =========================================================
	        // SUCCESS
	        // =========================================================

	        return ResponseEntity.ok(
	                "Test Result Uploaded Successfully."
	        );

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(
	                        HttpStatus.INTERNAL_SERVER_ERROR
	                )
	                .body(
	                        "Error merging PDFs: "
	                                + e.getMessage()
	                );
	    }
	}


	@PostMapping(value = "/rfi/getSignedXmlRequest", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
	@CrossOrigin(origins = "https://pmis-wcrindianrailways.org")
	public ResponseEntity<SignedXmlResponse> getSignedXmlRequest(@RequestPart("pdfBlob") MultipartFile pdfBlob,
			@RequestParam("sc") String sc, @RequestParam("txnId") String txnId, @RequestParam("rfiId") Long rfiId,
			@RequestParam("signerName") String signerName, @RequestParam("contractorName") String companyName,
			@RequestParam("signY") int signY) {

		System.out.println("Controller hit! RFI ID: " + sc + ", TXN ID: " + txnId);

		try {
			byte[] pdfData = pdfBlob.getBytes();
			boolean isSave = inspectionService.SaveTxnIdSetEStatusCon(txnId, rfiId, ESignStatus.CON_PENDING);
			SignedXmlResponse signedXmlResponse = esignService.getSignedXmlRequestFromDocument(pdfData, sc, txnId,
					signerName, companyName, signY);

			return ResponseEntity.ok(signedXmlResponse);

		} catch (Exception e) {
			e.printStackTrace(); // log exception
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
		}
	}

	@PostMapping(value = "/rfi/getEngSignedXmlRequest", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
	@CrossOrigin(origins = "https://pmis-wcrindianrailways.org")
	public ResponseEntity<SignedXmlResponse> getEngSignedXmlRequest(@RequestParam("sc") String sc,
			@RequestParam("rfiId") Long rfiId, @RequestParam("signerName") String signerName,
			@RequestParam("engineerName") String engineerName, @RequestParam("signY") int signY) {

		try {
			// Get last contractor txnId
			String contractorTxnId = inspectionService.getLastTxnIdForRfi(rfiId);

			if (contractorTxnId == null) {
				return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
			}

			// Check contractor eSign status
			ESignStatus eStatus = inspectionService.getEsignStatusEngg(rfiId);

			if (eStatus != ESignStatus.CON_SUCCESS) {
				// Return a response with an error message instead of a plain string
				SignedXmlResponse errorResponse = new SignedXmlResponse();
				errorResponse.setError("Contractor not yet submitted");
				return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
			}

			// Load signed contractor PDF
			Path signedPdfPath = Paths.get(pdfStoragePath, "signed_" + contractorTxnId + "_temp.pdf");
			if (!Files.exists(signedPdfPath)) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
			}

			byte[] pdfData = Files.readAllBytes(signedPdfPath);

			// Generate eSign XML request
			SignedXmlResponse signedXmlResponse = esignService.getEngSignedXmlRequestFromDocument(pdfData, sc,
					contractorTxnId, signerName, engineerName, signY);
			signedXmlResponse.setTxnId(contractorTxnId);

			return ResponseEntity.ok(signedXmlResponse);

		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
		}
	}

	@PostMapping("/rfi/signedResponse")
	public String signedResponse(
	        @RequestParam("espTxnID") String espTxnID,
	        @RequestParam("eSignResponse") String eSignResponse) {

	    try {

	        System.out.println("========== ESIGN CALLBACK ==========");
	        System.out.println("espTxnID: " + espTxnID);
	        System.out.println(
	                "eSignResponse length: "
	                + (eSignResponse != null
	                        ? eSignResponse.length()
	                        : 0)
	        );

	        // =====================================================
	        // FIND TRANSACTION USING C-DAC TXN ID
	        // =====================================================

	        EsignTransaction transaction =
	                esignTransactionRepository
	                        .findByTxnId(espTxnID)
	                        .orElseThrow(() ->
	                                new RuntimeException(
	                                        "eSign transaction not found for txnId: "
	                                        + espTxnID
	                                ));

	        // =====================================================
	        // GET USER ID FROM TRANSACTION
	        // =====================================================

	        String userId = transaction.getUserId();

	        System.out.println("eSign User ID: " + userId);

	        // =====================================================
	        // SAVE SIGNED XML
	        // =====================================================

	        String decodedXml = eSignResponse;

	        esignService.saveUserEsignedXml(
	                userId,
	                decodedXml,
	                espTxnID
	        );

	        // =====================================================
	        // UPDATE TRANSACTION STATUS
	        // =====================================================

	        transaction.setStatus("SUCCESS");

	        esignTransactionRepository.save(transaction);

	        System.out.println(
	                "eSign transaction completed successfully. TXN ID: "
	                + espTxnID
	        );

	        return buildHtmlMessage(
	                "eSign completed successfully!",
	                true
	        );

	    } catch (Exception e) {

	        e.printStackTrace();

	        return buildHtmlMessage(
	                "eSign failed!",
	                false
	        );
	    }
	}

	@PostMapping("/rfi/stampPdfFromXml")
	public ResponseEntity<Map<String, String>> stampPdfFromXml(@RequestParam("rfiId") String rfiId,
			@RequestParam("txnId") String txnId, HttpSession session) {

		Map<String, String> response = new HashMap<>();
		try {
			String userId = (String) session.getAttribute("userId");
			if (userId == null) {
				throw new RuntimeException("User not logged in");
			}

			// Use Paths.get() for platform-independent paths
			String xmlFilePath = Paths.get(dscStoragePath, userId, "signed.xml").toString();

			esignService.stampPdfFromXml(rfiId, xmlFilePath, userId, txnId);

			response.put("status", "success");
			response.put("message", "Contractor e-sign successfully from XML");
			return ResponseEntity.ok(response);

		} catch (Exception e) {
			e.printStackTrace();
			response.put("status", "error");
			response.put("message", e.getMessage());
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		}
	}

	@PostMapping("/rfi/stampEnggPdfFromXml")
	public ResponseEntity<Map<String, String>> stampEnggPdfFromXml(@RequestParam("rfiId") String rfiId,
			HttpSession session) {

		Map<String, String> response = new HashMap<>();
		try {
			String userId = (String) session.getAttribute("userId");
			if (userId == null) {
				throw new RuntimeException("User not logged in");
			}

			// Platform-independent path
			String xmlFilePath = Paths.get(dscStoragePath, userId, "signed.xml").toString();

			esignService.stampEnggPdfFromXml(rfiId, xmlFilePath, userId);

			response.put("status", "success");
			response.put("message", "Engineer e-sign successfully from XML");
			return ResponseEntity.ok(response);

		} catch (Exception e) {
			e.printStackTrace();
			response.put("status", "error");
			response.put("message", e.getMessage());
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
		}
	}

	/*
	 * private String buildHtmlMessage(String message, boolean success) { String
	 * color = success ? "green" : "red";
	 *
	 * return
	 * "<html><body style='font-family:Arial; text-align:center; padding-top:40px;'>"
	 * + "<h2 style='color:" + color + ";'>" + message + "</h2>" +
	 * "<p>You may close this window and return to the application.</p>" +
	 * "</body></html>"; }
	 */

	private String buildHtmlMessage(String message, boolean success) {
		String color = success ? "green" : "red";

		return "<html><body style='font-family:Arial; text-align:center; padding-top:40px;'>" + "<h2 style='color:"
				+ color + ";'>" + message + "</h2>" + "<p>You may close this window and return to the application.</p>"
				+ (success
						? "<script>" + "if (window.opener) {" + "  window.opener.postMessage('esign-completed', '*');"
								+ "}" + "window.close();" + "</script>"
						: "")
				+ "</body></html>";
	}

	private String buildHtmlRedirect(String message, boolean success) {
		String bgColor = success ? "#d4edda" : "#f8d7da";
		String textColor = success ? "#155724" : "#721c24";

		return "<!DOCTYPE html>\n" + "<html>\n" + "<head>\n" + "<title>eSign Status</title>\n" + "<script>\n"
				+ "  if (window.opener) {\n" + "    window.opener.postMessage({ type: 'esignStatus', success: "
				+ success + ", message: '" + message + "' }, '*');\n" + "  }\n"
				+ "  setTimeout(() => window.close(), 3000);\n" + "</script>\n" + "<style>\n"
				+ "body { font-family: Arial, sans-serif; text-align: center; margin-top: 100px; }\n"
				+ ".msg { background-color: " + bgColor + "; color: " + textColor
				+ "; padding: 20px; border-radius: 5px; display: inline-block; }\n" + "</style>\n" + "</head>\n"
				+ "<body><div class='msg'>" + message + "</div></body></html>";
	}

//	@PostMapping("/rfi/engineerSignedResponse")
//	public String engineerSignedResponse(@RequestParam("espTxnID") String espTxnID,
//			@RequestParam("eSignResponse") String eSignResponse, HttpSession session) {
//
//		String message = "Engineer Digital signed successfully!";
//
//		try {
//			String signerName = extractSignerName(eSignResponse);
//			esignService.signWithDSEngineer(espTxnID, eSignResponse, signerName);
//
//			// Fetch Engineer RFI details if needed
////			RFI rfi = inspectionService.getRFIIdTxnId(espTxnID, "Engineer");
////			session.setAttribute("rfi", rfi);
//			inspectionService.saveESignStatusEngg(ESignStatus.ENGG_SUCCESS, espTxnID);
//			esignWebSocketService.sendStatusUpdate(espTxnID, "SUCCESS", "Engineer eSign completed successfully!");
//
//			// ? Success HTML with postMessage to parent
//			return buildHtmlRedirect(message, true);
//
//		} catch (Exception e) {
//			e.printStackTrace();
//			// Optional: save failure
//			try {
//				esignWebSocketService.sendStatusUpdate(espTxnID, "FAILED", "Engineer eSign failed!");
//
//				inspectionService.saveESignStatusEngg(ESignStatus.ENGG_FAILED, espTxnID);
//			} catch (Exception ex) {
//				ex.printStackTrace();
//			}
//
//			return buildHtmlRedirectEngg("Engineer eSign Failed!", false);
//		}
//	}

	// Reuse the same buildHtmlRedirect for both Contractor and Engineer
	private String buildHtmlRedirectEngg(String message, boolean success) {
		String bgColor = success ? "#d4edda" : "#f8d7da";
		String textColor = success ? "#155724" : "#721c24";

		return "<!DOCTYPE html>\n" + "<html>\n" + "<head>\n" + "<title>eSign Status</title>\n" + "<script>\n"
				+ "  if (window.opener) {\n" + "    window.opener.postMessage({ type: 'esignStatus', success: "
				+ success + ", message: '" + message + "' }, '*');\n" + "  }\n"
				+ "  setTimeout(() => window.close(), 3000);\n" + "</script>\n" + "<style>\n"
				+ "body { font-family: Arial, sans-serif; text-align: center; margin-top: 100px; }\n"
				+ ".msg { background-color: " + bgColor + "; color: " + textColor
				+ "; padding: 20px; border-radius: 5px; display: inline-block; }\n" + "</style>\n" + "</head>\n"
				+ "<body><div class='msg'>" + message + "</div></body></html>";
	}

	public String extractSignerName(String eSignResponse) throws Exception {
		// Parse the eSignResponse XML
		DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
		factory.setNamespaceAware(true); // in case XML has namespaces
		DocumentBuilder builder = factory.newDocumentBuilder();
		Document doc = builder.parse(new ByteArrayInputStream(eSignResponse.getBytes("UTF-8")));

		// Get the UserX509Certificate nodes
		NodeList certNodes = doc.getElementsByTagName("UserX509Certificate");
		if (certNodes.getLength() > 0) {
			String base64Cert = certNodes.item(0).getTextContent().replaceAll("\\s+", "");
			byte[] certBytes = Base64.getDecoder().decode(base64Cert);

			// Generate X509 certificate
			CertificateFactory certFactory = CertificateFactory.getInstance("X.509");
			X509Certificate cert = (X509Certificate) certFactory
					.generateCertificate(new ByteArrayInputStream(certBytes));

			// Extract CN (Common Name) from Subject DN
			String dn = cert.getSubjectX500Principal().getName();
			for (String part : dn.split(",")) {
				part = part.trim();
				if (part.startsWith("CN=")) {
					return part.substring(3); // Return the CN value
				}
			}
		}
		return null; // Return null if no certificate or CN found
	}

	@GetMapping("/rfi/getPdf")
	public ResponseEntity<byte[]> getPdf(@RequestParam("rfiId") String rfiId) {
		try {
			String pdfPath = pdfStoragePath + rfiId + ".pdf";
			File pdfFile = new File(pdfPath);

			if (!pdfFile.exists()) {
				return ResponseEntity.notFound().build();
			}

			byte[] pdfBytes = Files.readAllBytes(pdfFile.toPath());

			return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
					.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=" + rfiId + ".pdf").body(pdfBytes);

		} catch (IOException e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@PostMapping(value = "/rfi/getSignedXmlRequestSimple", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
	public ResponseEntity<SignedXmlResponse> getSignedXmlRequestSimple(
	        @RequestPart("pdfBlob") MultipartFile pdfBlob,
	        @RequestParam("sc") String sc,
	        @RequestParam("txnId") String txnId,
	        @RequestParam("signerName") String signerName,
	        @RequestParam("contractorName") String companyName,
	        @RequestParam("signY") int signY,
	        HttpSession session) {

	    System.out.println("Controller hit! RFI ID: " + sc + ", TXN ID: " + txnId);

	    try {

	        // =====================================================
	        // GET LOGGED-IN USER FROM SESSION
	        // =====================================================

	        Object userIdObj = session.getAttribute("userId");

	        if (userIdObj == null) {
	            throw new RuntimeException("User not logged in");
	        }

	        String userId = userIdObj.toString();

	        System.out.println("eSign User ID: " + userId);
	        System.out.println("eSign TXN ID: " + txnId);

	        // =====================================================
	        // SAVE ESIGN TRANSACTION
	        // =====================================================

	        EsignTransaction transaction = new EsignTransaction();

	        transaction.setTxnId(txnId);
	        transaction.setUserId(userId);
	        transaction.setStatus("INITIATED");

	        esignTransactionRepository.save(transaction);

	        System.out.println(
	                "eSign transaction saved successfully. TXN ID: " + txnId
	        );

	        // =====================================================
	        // GENERATE ESIGN REQUEST
	        // =====================================================

	        byte[] pdfData = pdfBlob.getBytes();

	        SignedXmlResponse signedXmlResponse =
	                esignService.getSignedXmlRequestFromDocument(
	                        pdfData,
	                        sc,
	                        txnId,
	                        signerName,
	                        companyName,
	                        signY
	                );

	        return ResponseEntity.ok(signedXmlResponse);

	    } catch (Exception e) {

	        e.printStackTrace();

	        return ResponseEntity
	                .status(HttpStatus.INTERNAL_SERVER_ERROR)
	                .body(null);
	    }
	}


	@PostMapping("/rfi/upload-attachment")
	public ResponseEntity<String> uploadUploadAttachment(@RequestParam("rfiId") Long rfiId,
			@RequestParam(value = "description", required = false) String description,
			@RequestParam("file") MultipartFile file, HttpSession session) {

		String userId = (String) session.getAttribute("userId");

		if (userId == null || userId.isEmpty()) {
			return ResponseEntity.badRequest().body("Session Expired Please Login!");
		}

		String result = inspectionService.uploadAttachment(rfiId, description, file, userId);

		if (result.toLowerCase().contains("success")) {
	          return ResponseEntity.ok(result);
        } else {
            return ResponseEntity.badRequest().body(result);
        }
    }


	 @GetMapping("/inspection-access")
	    public ResponseEntity<?> getInspectionAccess(
	            @RequestParam String rfiCategory,
	            HttpSession session) {

	        Object userIdObject =
	                session.getAttribute("userId");

	        if (userIdObject == null) {

	            return ResponseEntity
	                    .status(HttpStatus.UNAUTHORIZED)
	                    .body(Map.of(
	                            "hasAccess", false,
	                            "accessType", "NO_ACCESS",
	                            "message", "User session expired"
	                    ));
	        }

	        String userId = userIdObject.toString();

	        String permissionType;

	        switch (rfiCategory.toUpperCase()) {

	            case "QUALITY_OR_SAFETY":
	            case "QUALITY":
	            case "SAFETY":
	                permissionType = "quality_or_safety";
	                break;

	            case "MATERIAL":
	                permissionType = "material";
	                break;

	            case "WORK":
	                permissionType = "work";
	                break;

	            default:
	                return ResponseEntity.ok(
	                        Map.of(
	                                "hasAccess", false,
	                                "accessType", "NO_ACCESS",
	                                "message",
	                                "Invalid RFI category"
	                        )
	                );
	        }

	        String accessType =
	                inspectionService.getInspectionAccess(
	                        userId,
	                        permissionType
	                );

	        if ("CONTRACTOR".equals(accessType)) {

	            return ResponseEntity.ok(
	                    Map.of(
	                            "hasAccess", true,
	                            "accessType", "CONTRACTOR",
	                            "permissionType", permissionType,
	                            "message",
	                            "Contractor inspection access granted"
	                    )
	            );
	        }

	        if ("ENGINEER".equals(accessType)) {

	            return ResponseEntity.ok(
	                    Map.of(
	                            "hasAccess", true,
	                            "accessType", "ENGINEER",
	                            "permissionType", permissionType,
	                            "message",
	                            "Engineer inspection access granted"
	                    )
	            );
	        }

	        return ResponseEntity.ok(
	                Map.of(
	                        "hasAccess", false,
	                        "accessType", "NO_ACCESS",
	                        "permissionType", permissionType,
	                        "message",
	                        "You do not have inspection permission for "
	                                + permissionType
	                )
	        );
	    }
}