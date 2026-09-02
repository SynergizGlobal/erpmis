package com.swr.swrbackend.rfi.serviceImpl;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.rfi.dto.EnclosureFileDto;
import com.swr.swrbackend.rfi.dto.InspectionStatus;
import com.swr.swrbackend.rfi.dto.RFIInspectionAutofillDTO;
import com.swr.swrbackend.rfi.dto.RfiEnclosureDTO;
import com.swr.swrbackend.rfi.dto.TestType;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIEnclosure;
import com.swr.swrbackend.rfi.entity.RFIInspectionDetails;
import com.swr.swrbackend.rfi.repository.RFIEnclosureRepository;
import com.swr.swrbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.service.RFIEnclosureService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RFIEnclosureServiceImpl implements RFIEnclosureService {

	private final RFIEnclosureRepository enclosureRepository;
	private final RFIInspectionDetailsRepository inspectionRepository;
	private final RFIRepository rfiRepository;

	@Value("${rfi.enclosures.upload-dir}")
	private String uploadDir;

	@Override
	public String uploadEnclosureFile(Long rfiId, String deptFk, String enclosureName, MultipartFile file,
	        String description) {

	    if (file == null || file.isEmpty()) {
	        throw new IllegalArgumentException("No file provided.");
	    }

	    long maxSize = 100 * 1024 * 1024;
	    if (file.getSize() > maxSize) {
	        throw new IllegalArgumentException("File size exceeds 100MB limit.");
	    }

	    String originalFilename = file.getOriginalFilename();
	    if (originalFilename == null || !originalFilename.contains(".")) {
	        throw new IllegalArgumentException("Invalid file name.");
	    }

	    String ext = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();

	    if (!ext.equals(".pdf")) {
	        throw new IllegalArgumentException("Only PDF files are allowed.");
	    }

	    if (isEncryptedPdf(file)) {
	        throw new IllegalArgumentException("Encrypted PDF is not allowed.");
	    }

	    String timeStamp = String.valueOf(System.currentTimeMillis());
	    String storedFileName = "rfi_" + rfiId + "_" + enclosureName +"_"+ timeStamp + ext;

	    Path uploadPath = Paths.get(uploadDir);

	    try {
	        if (!Files.exists(uploadPath)) {
	            Files.createDirectories(uploadPath);
	        }

	        Path filePath = uploadPath.resolve(storedFileName);
	        file.transferTo(filePath.toFile());

	        RFI rfi = rfiRepository.findById(rfiId)
	                .orElseThrow(() -> new IllegalArgumentException("Invalid RFI ID"));

	        RFIEnclosure enclosure = new RFIEnclosure();
	        enclosure.setRfi(rfi);
	        enclosure.setEnclosureName(enclosureName);              
	        enclosure.setEnclosureUploadFile(filePath.toString());  
	        enclosure.setDescription(description);
	        enclosure.setUploadedBy("Engg".equalsIgnoreCase(deptFk) ? "Engg" : "CON");
	        enclosure.setLocked(!"Engg".equalsIgnoreCase(deptFk));



	        enclosureRepository.save(enclosure);

	        return storedFileName;

	    } catch (IOException e) {
	        throw new RuntimeException("Failed to save file: " + e.getMessage(), e);
	    }
	}



	private boolean isEncryptedPdf(MultipartFile file) {
		try (InputStream is = file.getInputStream()) {
			PDDocument document = PDDocument.load(is);
			boolean encrypted = document.isEncrypted();
			document.close();
			return encrypted;
		} catch (Exception e) {
			// If PDFBox fails to read, assume encrypted or corrupted
			return true;
		}
	}

	public List<EnclosureFileDto> getEnclosures(Long rfiId) {

	    List<RFIEnclosure> rows = enclosureRepository.findByRfiId(rfiId);

	    Map<String, EnclosureFileDto> grouped = new LinkedHashMap<>();

	    for (RFIEnclosure row : rows) {

	        String key =
	                row.getEnclosureName() + "__" +
	                (row.getDescription() == null ? "" : row.getDescription());

	        EnclosureFileDto dto = grouped.computeIfAbsent(key, k -> {

	            EnclosureFileDto d = new EnclosureFileDto();

	            d.setId(row.getId());
	            d.setDescription(row.getDescription());
	            d.setEnclosureName(row.getEnclosureName());
	            d.setFiles(new ArrayList<>());

	            return d;
	        });

	        if (row.getEnclosureUploadFile() != null) {
	            dto.getFiles().add(row.getEnclosureUploadFile());
	        }
	    }

	    return new ArrayList<>(grouped.values());
	}

	@Override
	public void deleteSingleFile(
	        Long enclosureUploadedFileId,
	        String deptFk) {

	    RFIEnclosure file = enclosureRepository
	            .findById(enclosureUploadedFileId)
	            .orElseThrow(() ->
	                    new IllegalArgumentException(
	                            "Invalid uploaded file ID"
	                    )
	            );

	    // Normalize department/user type
	    String currentUser;

	    if (deptFk == null || deptFk.trim().isEmpty()) {
	        throw new SecurityException(
	                "User department information not found"
	        );
	    }

	    if (deptFk.equalsIgnoreCase("CONTRACTOR")) {

	        currentUser = "CON";

	    } else if (deptFk.equalsIgnoreCase("ENGG")) {

	        currentUser = "ENGG";

	    } else {

	        currentUser = deptFk.trim();
	    }

	    String uploadedBy =
	            file.getUploadedBy() != null
	                    ? file.getUploadedBy().trim().toUpperCase()
	                    : "";

	    // Security check
	    if (!uploadedBy.equals(currentUser.toUpperCase())) {

	        throw new SecurityException(
	                "You cannot delete files uploaded by "
	                        + file.getUploadedBy()
	        );
	    }

	    // Delete physical file
	    try {

	        String path = file.getEnclosureUploadFile();

	        if (path != null && !path.trim().isEmpty()) {

	            Files.deleteIfExists(
	                    Paths.get(path)
	            );
	        }

	    } catch (IOException e) {

	        throw new RuntimeException(
	                "File delete error: "
	                        + e.getMessage(),
	                e
	        );
	    }

	    enclosureRepository.delete(file);
	}

	@Override
	public RFIInspectionAutofillDTO getAutofillData(Long rfiId) {

		RFI rfi = rfiRepository.findById(rfiId).orElseThrow(() -> new RuntimeException("RFI not found"));

		Optional<RFIInspectionDetails> inspectionOpt = inspectionRepository.findByRfiId(rfiId);

		RFIInspectionAutofillDTO dto = new RFIInspectionAutofillDTO();
		dto.setNameOfWork(rfi.getWork());
		dto.setStructureType(rfi.getStructureType());
		dto.setComponent(rfi.getComponent());
		dto.setRfiNo(rfi.getRfi_Id());

		dto.setDate(rfi.getDateOfInspection() != null ? rfi.getDateOfInspection().toString() : "");

		if (inspectionOpt.isPresent()) {
			RFIInspectionDetails insp = inspectionOpt.get();
			dto.setLocation(insp.getLocation() != null ? insp.getLocation() : rfi.getLocation());
		} else {
			dto.setLocation(rfi.getLocation());
		}

		return dto;
	}

	@Value("${file.site.test.dir}")
	private String uploadDirTest;

	@Override
	public void processConfirmation(InspectionStatus status, TestType testType, List<MultipartFile> files) {

		if (files != null) {
			files.forEach(file -> {
				try {
					saveFile(file);
				} catch (Exception e) {

					e.printStackTrace();
				}
			});
		}

		// Optional: persist to DB
		// System.out.println("Saved: status=" + status + ", test=" + testType);
	}

	private void saveFile(MultipartFile file) throws Exception {
		if (file.isEmpty())
			return;

		try {
			Files.createDirectories(Paths.get(uploadDirTest));
			Path dest = Paths.get(uploadDirTest).resolve(Paths.get(file.getOriginalFilename())).normalize()
					.toAbsolutePath();

			if (!dest.getParent().equals(Paths.get(uploadDirTest).toAbsolutePath())) {
				throw new Exception("Cannot write file outside designated directory");
			}

			try (InputStream is = file.getInputStream()) {
				Files.copy(is, dest, StandardCopyOption.REPLACE_EXISTING);
			}
		} catch (IOException e) {
			throw new Exception("Failed to store " + file.getOriginalFilename(), e);
		}
	}



    @Override
    public List<RfiEnclosureDTO> getRfiEnclosures(String rfiCategory,List<String> rfiDescription) {
        return enclosureRepository.findEnclosureOptionsByCategory(rfiCategory,rfiDescription);
    }

}
