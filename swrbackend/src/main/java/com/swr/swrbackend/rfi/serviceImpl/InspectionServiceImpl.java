package com.swr.swrbackend.rfi.serviceImpl;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.apache.pdfbox.io.IOUtils;
import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.apache.pdfbox.multipdf.PDFMergerUtility;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Image;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.swr.swrbackend.rfi.constants.ESignStatus;
import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.constants.InspectionSubmitResult;
import com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus;
import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.InspectionStatus;
import com.swr.swrbackend.rfi.dto.MeasurementDTO;
import com.swr.swrbackend.rfi.dto.RFIInspectionRequestDTO;
import com.swr.swrbackend.rfi.dto.RfiInspectionDTO;
import com.swr.swrbackend.rfi.dto.RfiStatusProjection;
import com.swr.swrbackend.rfi.dto.SupportingDoc;
import com.swr.swrbackend.rfi.dto.SupportingDocDTO;
import com.swr.swrbackend.rfi.entity.Measurements;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIInspectionDetails;
import com.swr.swrbackend.rfi.entity.RfiAttachments;
import com.swr.swrbackend.rfi.entity.RfiValidation;
import com.swr.swrbackend.rfi.repository.MeasurementsRepository;
import com.swr.swrbackend.rfi.repository.RFIInspectionDetailsRepository;
import com.swr.swrbackend.rfi.repository.RFIRepository;
import com.swr.swrbackend.rfi.repository.UploadAttachmentRepository;
import com.swr.swrbackend.rfi.service.InspectionService;
import com.swr.swrbackend.rfi.service.RfiFileStorageService;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InspectionServiceImpl implements InspectionService {

	private final JdbcTemplate jdbcTemplate;

	private final RFIRepository rfiRepository;
	private final RFIInspectionDetailsRepository inspectionRepository;
	private final MeasurementsRepository measurementsRepository;
	private final UploadAttachmentRepository uploadAttachmentRepository;
	
	@Qualifier("rfiFileStorageService")
	private final RfiFileStorageService fileStorageService;
	
	@Value("${rfi.pdf.storage-path}")
	private String pdfStoragePath;

	@Value("${rfi.inspection.images.upload-dir}")
	private String uploadDir;

	@Value("${supporting.docs.upload-dir}")
	private String supportingDocsUploadDir;
	
	@Value("${rfi.attachments.upload-dir}")
	private String rfiAttachmentsUploadDir;
	
	@Value("${file.site.test.dir}")
	private String rfiTestReportUploadDir;


	@Override
	public RfiInspectionDTO getById(Long id) {
		RFI rfi = rfiRepository.findById(id).orElseThrow(() -> new RuntimeException("RFI not found with ID: " + id));

		RfiInspectionDTO dto = new RfiInspectionDTO();
		dto.setId(rfi.getId());
		dto.setRfiId(rfi.getRfi_Id());
		dto.setWork(rfi.getWork());
		dto.setContract(rfi.getContract());
		dto.setContractor(rfi.getAssignedPersonContractor());
		dto.setActivity(rfi.getActivity());
		dto.setDescription(rfi.getDescription());
		dto.setLocation(rfi.getLocation());
		dto.setDataOfInspection(rfi.getDateOfInspection());
		dto.setTimeOfInspection(rfi.getTimeOfInspection());
		dto.setNameOfContractorReprsentative(rfi.getNameOfRepresentative());
		return dto;

	}

	@Override
	@Transactional
	public Long startInspection(
	        RFIInspectionRequestDTO dto,
	        MultipartFile selfie,
	        MultipartFile testDocument,
	        List<MultipartFile> supportingFiles,
	        String deptFk) throws Exception {

	    String deptFkPar =
	            deptFk.equalsIgnoreCase("Engg")
	                    ? "Engg"
	                    : "CON";

	    // ====================================================
	    // GET RFI
	    // ====================================================

	    RFI rfi =
	            rfiRepository.findById(dto.getRfiId())
	                    .orElseThrow(() ->
	                            new RuntimeException(
	                                    "RFI not found with ID: "
	                                            + dto.getRfiId()
	                            )
	                    );

	    // ====================================================
	    // UPDATE REPRESENTATIVE
	    // ====================================================

	    if (
	            dto.getNameOfRepresentative() != null
	                    &&
	            !dto.getNameOfRepresentative()
	                    .equals(rfi.getNameOfRepresentative())
	    ) {

	        rfi.setNameOfRepresentative(
	                dto.getNameOfRepresentative()
	        );
	    }

	    // ====================================================
	    // GET / CREATE INSPECTION
	    // ====================================================

	    Optional<RFIInspectionDetails> existingInspectionOpt =
	            inspectionRepository.findByRfiAndUploadedBy(
	                    rfi,
	                    deptFkPar
	            );

	    RFIInspectionDetails inspection =
	            existingInspectionOpt.orElse(
	                    new RFIInspectionDetails()
	            );

	    inspection.setRfi(rfi);

	    // ====================================================
	    // SET DEPARTMENT / STATUS
	    // ====================================================

	    if ("Engg".equalsIgnoreCase(deptFk)) {

	        inspection.setUploadedBy("Engg");

	        rfi.setStatus(
	                EnumRfiStatus.AE_INSP_ONGOING
	        );

	    } else {

	        inspection.setUploadedBy("CON");

	        rfi.setStatus(
	                EnumRfiStatus.CON_INSP_ONGOING
	        );
	    }

	    // ====================================================
	    // INSPECTION STATUS
	    // ====================================================

	    if (dto.getInspectionStatus() != null) {

	        inspection.setInspectionStatus(
	                dto.getInspectionStatus()
	        );
	    }

	    // ====================================================
	    // INSPECTION MODE
	    // ====================================================

	    if (dto.getInspectionMode() != null) {

	        rfi.setInspectionMode(
	                dto.getInspectionMode()
	        );
	    }

	    // ====================================================
	    // SELFIE
	    // ====================================================

	    if (selfie != null && !selfie.isEmpty()) {

	        inspection.setSelfiePath(
	                saveFile(selfie)
	        );
	    }

	    // ====================================================
	    // TEST DOCUMENT
	    // ====================================================

	    if (testDocument != null && !testDocument.isEmpty()) {

	        inspection.setTestSiteDocuments(
	                saveFileTestReport(
	                        dto.getRfiId(),
	                        dto.getInspectionStatus(),
	                        testDocument
	                )
	        );
	    }

	    // ====================================================
	    // SUPPORTING DOCUMENTS
	    // ====================================================

	    if (
	            supportingFiles != null
	                    &&
	            !supportingFiles.isEmpty()
	                    &&
	            dto.getSupportingDescriptions() != null
	    ) {

	        List<SupportingDoc> existingDocs =
	                new ArrayList<>();

	        if (
	                inspection.getSupportingDocuments() != null
	                        &&
	                !inspection.getSupportingDocuments().isEmpty()
	        ) {

	            ObjectMapper mapper =
	                    new ObjectMapper();

	            existingDocs =
	                    new ArrayList<>(
	                            Arrays.asList(
	                                    mapper.readValue(
	                                            inspection.getSupportingDocuments(),
	                                            SupportingDoc[].class
	                                    )
	                            )
	                    );
	        }

	        // ====================================================
	        // SAVE NEW SUPPORTING FILES
	        // ====================================================

	        for (
	                int i = 0;
	                i < supportingFiles.size();
	                i++
	        ) {

	            MultipartFile file =
	                    supportingFiles.get(i);

	            String description =
	                    dto.getSupportingDescriptions()
	                            .get(i);

	            String savedPath =
	                    saveSupportingFile(
	                            dto.getRfiId(),
	                            file
	                    );

	            existingDocs.add(
	                    new SupportingDoc(
	                            savedPath,
	                            description
	                    )
	            );
	        }

	        // ====================================================
	        // SAVE SUPPORTING DOCUMENT JSON
	        // ====================================================

	        ObjectMapper mapper =
	                new ObjectMapper();

	        inspection.setSupportingDocuments(
	                mapper.writeValueAsString(
	                        existingDocs
	                )
	        );

	        inspection.setDocumentsDescription(
	                existingDocs.stream()
	                        .map(
	                                SupportingDoc::
	                                        getDocumentsDescription
	                        )
	                        .collect(
	                                Collectors.joining(",")
	                        )
	        );
	    }

	    // ====================================================
	    // LOCATION
	    // ====================================================

	    if (dto.getLocation() != null) {

	        inspection.setLocation(
	                dto.getLocation()
	        );
	    }

	    // ====================================================
	    // CHAINAGE
	    // ====================================================

	    if (dto.getChainage() != null) {

	        inspection.setChainage(
	                dto.getChainage()
	        );
	    }

	    // ====================================================
	    // INSPECTION DATE / TIME
	    // ====================================================

	    if (inspection.getId() == null) {

	        inspection.setDateOfInspection(
	                LocalDate.now()
	        );

	        inspection.setTimeOfInspection(
	                LocalTime.now()
	        );
	    }

	    // ====================================================
	    // DESCRIPTION ENCLOSURE
	    // ====================================================

	    if (dto.getDescriptionEnclosure() != null) {

	        inspection.setDescriptionEnclosure(
	                dto.getDescriptionEnclosure()
	        );
	    }

	    // ====================================================
	    // OTHER INSPECTION DETAILS
	    // ====================================================

	    if (dto.getInspectionStatus() != null) {

	        inspection.setInspectionStatus(
	                dto.getInspectionStatus()
	        );
	    }

	    if (dto.getTestInsiteLab() != null) {

	        inspection.setTestInsiteLab(
	                dto.getTestInsiteLab()
	        );
	    }

	    if (dto.getEngineerRemarks() != null) {

	        inspection.setEngineerRemarks(
	                dto.getEngineerRemarks()
	        );
	    }

	    if (
	            "CON".equalsIgnoreCase(deptFk)
	                    &&
	            dto.getMeasurements() != null
	    ) {

	        // ====================================================
	        // DELETE EXISTING MEASUREMENTS FOR THIS RFI
	        // ====================================================

	        measurementsRepository.deleteByRfiId(rfi.getId());


	        // ====================================================
	        // INSERT CURRENT MEASUREMENTS
	        // ====================================================

	        List<Measurements> measurementEntities = new ArrayList<>();

	        for (MeasurementDTO mDto : dto.getMeasurements()) {

	            if (mDto == null) {
	                continue;
	            }

	            Measurements measurement = new Measurements();

	            // RFI relation
	            measurement.setRfi(rfi);

	            // Activity details
	            measurement.setActivityIdFk(
	                    mDto.getActivityIdFk()
	            );

	            measurement.setActivityName(
	                    mDto.getActivityName()
	            );

	            // Measurement details
	            measurement.setMeasurementType(
	                    mDto.getMeasurementType()
	            );

	            measurement.setLength(
	                    mDto.getL()
	            );

	            measurement.setBreadth(
	                    mDto.getB()
	            );

	            measurement.setHeight(
	                    mDto.getH()
	            );

	            measurement.setWeight(
	                    mDto.getWeight()
	            );

	            measurement.setUnits(
	                    mDto.getUnits()
	            );

	            measurement.setNoOfItems(
	                    mDto.getNo()
	            );

	            measurement.setTotalQty(
	                    mDto.getTotalQty()
	            );

	            measurementEntities.add(measurement);
	        }

	        // ====================================================
	        // SAVE CURRENT MEASUREMENTS
	        // ====================================================

	        if (!measurementEntities.isEmpty()) {
	            measurementsRepository.saveAll(measurementEntities);
	        }
	    }

	    // ====================================================
	    // WORK STATUS
	    // ====================================================

	    inspection.setWorkStatus(
	            InspectionWorkFlowStatus.draft
	    );

	    // ====================================================
	    // SAVE RFI
	    // ====================================================

	    rfiRepository.save(rfi);

	    // ====================================================
	    // SAVE INSPECTION
	    // ====================================================

	    inspectionRepository.save(
	            inspection
	    );

	    // ====================================================
	    // RETURN INSPECTION ID
	    // ====================================================

	    return inspection.getId();
	}
	
	
	
	
	
	
	
	
	
	@Transactional

    public InspectionSubmitResult finalizeInspection(

            RFIInspectionRequestDTO dto,

            MultipartFile selfie,

            MultipartFile testDocument,

            List<MultipartFile> supportingFiles,

            String deptFk,

            String userName,

            String userId) throws Exception {

        RFI rfi = rfiRepository.findById(dto.getRfiId())

                .orElseThrow(() ->

                        new RuntimeException(

                                "RFI not found with ID: " + dto.getRfiId()

                        )

                );

        RFIInspectionDetails inspection;

        RFIInspectionDetails conInspection;

        String deptFkPar =

                (deptFk != null && deptFk.equalsIgnoreCase("Engg"))

                        ? "Engg"

                        : "CON";

        // ====================================================

        // GET INSPECTION

        // ====================================================

        if (dto.getInspectionId() == null) {

            inspection = inspectionRepository

                    .findByRfiAndUploadedBy(rfi, deptFkPar)

                    .orElse(new RFIInspectionDetails());

            inspection.setRfi(rfi);

        } else {

            inspection = inspectionRepository

                    .findById(dto.getInspectionId())

                    .orElseThrow(() ->

                            new RuntimeException(

                                    "Inspection not found with ID: "

                                            + dto.getInspectionId()

                            )

                    );

        }

        // ====================================================

        // GET CONTRACTOR INSPECTION

        // ====================================================

        conInspection = inspectionRepository

                .findByRfiAndUploadedBy(rfi, "CON")

                .orElse(new RFIInspectionDetails());

        // ====================================================

        // SET UPLOADED BY

        // ====================================================

        if ("Engg".equalsIgnoreCase(deptFk)) {

            inspection.setUploadedBy("Engg");

        } else {

            inspection.setUploadedBy("CON");

        }

        // ====================================================

        // BASIC INSPECTION DETAILS

        // ====================================================

        inspection.setDateOfInspection(LocalDate.now());

        inspection.setTimeOfInspection(LocalTime.now());

        if (dto.getInspectionMode() != null) {

            rfi.setInspectionMode(dto.getInspectionMode());

        }

        if (dto.getLocation() != null) {

            inspection.setLocation(dto.getLocation());

        }

        if (dto.getChainage() != null) {

            inspection.setChainage(dto.getChainage());

        }

        if (dto.getInspectionStatus() != null) {

            inspection.setInspectionStatus(

                    dto.getInspectionStatus()

            );

        }

        if (dto.getTestInsiteLab() != null) {

            inspection.setTestInsiteLab(

                    dto.getTestInsiteLab()

            );

        }

        if (dto.getEngineerRemarks() != null) {

            inspection.setEngineerRemarks(

                    dto.getEngineerRemarks()

            );

        }

        if (dto.getDescriptionEnclosure() != null) {

            inspection.setDescriptionEnclosure(

                    dto.getDescriptionEnclosure()

            );

        }

        // ====================================================

        // SELFIE

        // ====================================================

        if (selfie != null && !selfie.isEmpty()) {

            inspection.setSelfiePath(

                    saveFile(selfie)

            );

        }

        // ====================================================

        // TEST DOCUMENT

        // ====================================================

        if (testDocument != null && !testDocument.isEmpty()) {

            inspection.setTestSiteDocuments(

                    saveFileTestReport(

                            dto.getRfiId(),

                            dto.getInspectionStatus(),

                            testDocument

                    )

            );

        }

        // ====================================================

        // SUPPORTING DOCUMENTS

        // ====================================================

        if (

                supportingFiles != null

                        &&

                !supportingFiles.isEmpty()

                        &&

                dto.getSupportingDescriptions() != null

        ) {

            List<SupportingDoc> existingDocs =

                    new ArrayList<>();

            // Load existing documents

            if (

                    inspection.getSupportingDocuments() != null

                            &&

                    !inspection.getSupportingDocuments().isEmpty()

            ) {

                ObjectMapper mapper =

                        new ObjectMapper();

                existingDocs = new ArrayList<>(

                        Arrays.asList(

                                mapper.readValue(

                                        inspection.getSupportingDocuments(),

                                        SupportingDoc[].class

                                )

                        )

                );

            }

            // Save new files

            for (int i = 0; i < supportingFiles.size(); i++) {

                MultipartFile file =

                        supportingFiles.get(i);

                String description =

                        dto.getSupportingDescriptions().get(i);

                String savedPath =

                        saveSupportingFile(

                                dto.getRfiId(),

                                file

                        );

                existingDocs.add(

                        new SupportingDoc(

                                savedPath,

                                description

                        )

                );

            }

            // Save updated JSON

            ObjectMapper mapper =

                    new ObjectMapper();

            inspection.setSupportingDocuments(

                    mapper.writeValueAsString(

                            existingDocs

                    )

            );

            inspection.setDocumentsDescription(

                    existingDocs.stream()

                            .map(

                                    SupportingDoc::getDocumentsDescription

                            )

                            .collect(

                                    Collectors.joining(",")

                            )

            );

        }

     // ====================================================

     // MEASUREMENTS

     // ====================================================

     List<Measurements> measurementEntities = new ArrayList<>();

     if (

             "CON".equalsIgnoreCase(deptFk)

                     &&

             dto.getMeasurements() != null

     ) {

         // ====================================================

         // DELETE EXISTING MEASUREMENTS FOR THIS RFI

         // ====================================================

         measurementsRepository.deleteByRfiId(

                 dto.getRfiId()

         );

         // ====================================================

         // CREATE CURRENT MEASUREMENTS

         // ====================================================

         for (MeasurementDTO mDto : dto.getMeasurements()) {

             if (mDto == null) {

                 continue;

             }

             Measurements measurement = new Measurements();

             // ====================================================

             // RFI RELATION

             // ====================================================

             measurement.setRfi(rfi);

             // ====================================================

             // ACTIVITY DETAILS

             // ====================================================

             measurement.setActivityIdFk(

                     mDto.getActivityIdFk()

             );

             measurement.setActivityName(

                     mDto.getActivityName()

             );

             // ====================================================

             // MEASUREMENT DETAILS

             // ====================================================

             measurement.setMeasurementType(

                     mDto.getMeasurementType()

             );

             measurement.setLength(

                     mDto.getL()

             );

             measurement.setBreadth(

                     mDto.getB()

             );

             measurement.setHeight(

                     mDto.getH()

             );

             measurement.setWeight(

                     mDto.getWeight()

             );

             measurement.setUnits(

                     mDto.getUnits()

             );

             measurement.setNoOfItems(

                     mDto.getNo()

             );

             measurement.setTotalQty(

                     mDto.getTotalQty()

             );

             measurementEntities.add(measurement);

         }

     }

        // ====================================================

        // WORK STATUS

        // ====================================================

        inspection.setWorkStatus(

                InspectionWorkFlowStatus.SUBMITTED

        );

        if (userName != null && !userName.isEmpty()) {

            inspection.setSubmittedBy(userName);

        }

        // ====================================================

        // ENGINEER SUBMISSION

        // ====================================================

        if ("Engg".equalsIgnoreCase(deptFk)) {

            if (

                    dto.getInspectionStatus() != null

                            &&

                    dto.getInspectionStatus()

                            .toString()

                            .equalsIgnoreCase("Rejected")

            ) {

                rfi.setEngineerSubmittedOn(

                        LocalDateTime.now()

                );

                rfi.setStatus(

                        EnumRfiStatus.INSPECTION_DONE

                );

            } else if (

                    dto.getInspectionStatus() != null

                            &&

                    dto.getInspectionStatus()

                            .toString()

                            .equalsIgnoreCase(

                                    "Returned_For_Rectification"

                            )

            ) {

                rfi.setStatus(

                        EnumRfiStatus.UNDER_CON_RECTIFICATION

                );

                rfi.setEStatus(

                        ESignStatus.CON_PENDING

                );

                conInspection.setRectifyMessage(

                        dto.getEngineerRemarks()

                );

                conInspection.setWorkStatus(

                        InspectionWorkFlowStatus.draft

                );

                inspection.setWorkStatus(

                        InspectionWorkFlowStatus.draft

                );

                inspectionRepository.save(

                        conInspection

                );

            } else {

                if (

                        rfi.getRfiRequired() != null

                                &&

                        rfi.getRfiRequired()

                                .equalsIgnoreCase("No")

                ) {

                    rfi.setStatus(

                            EnumRfiStatus.INSPECTION_DONE

                    );

                } else {

                    rfi.setStatus(

                            EnumRfiStatus.INSPECTED_BY_AE

                    );

                }

                rfi.setEngineerSubmittedOn(

                        LocalDateTime.now()

                );

//                if (rfi.getRfiCategory() == RfiCategory.WORK
//                        && rfi.getRfiRequired() != null
//                        && rfi.getRfiRequired().equalsIgnoreCase("No")) {
//                	
//            	 // ====================================================
//                // ADD P6 ACTIVITY PROGRESS
//                // ====================================================
//
//                String structureType = rfi.getStructureType();
//
//                if (structureType != null
//                        && ("earthwork".equalsIgnoreCase(structureType.trim())
//                            || "blanketing".equalsIgnoreCase(structureType.trim()))) {
//
//                    // Earthwork / Blanketing has only one measurement row
//                    MeasurementDTO measurement =
//                            dto.getMeasurements() != null
//                                    && !dto.getMeasurements().isEmpty()
//                                    ? dto.getMeasurements().get(0)
//                                    : null;
//
//                    if (measurement == null || measurement.getTotalQty() == null) {
//                        throw new IllegalStateException(
//                                "Measurement quantity is missing for RFI ID: "
//                                        + rfi.getId()
//                        );
//                    }
//
//                    inspectionRepository.addP6ActivityProgressForEarthWorkORBlanketing(
//                            rfi.getDateOfSubmission(),
//                            measurement.getTotalQty(),
//                            LocalDateTime.now(),
//                            userId,
//                            rfi.getId()
//                    );
//
//                } else {
//
//                    // Other structure types use the measurements-based query
//                    inspectionRepository.addP6ActivityProgress(
//                            rfi.getDateOfSubmission(),
//                            LocalDateTime.now(),
//                            userId,
//                            rfi.getId()
//                    );
//                }
//
//               }
            }

        }

        // ====================================================

        // CONTRACTOR SUBMISSION

        // ====================================================

        else {

            rfi.setContractorSubmittedOn(

                    LocalDateTime.now()

            );

            rfi.setStatus(

                    EnumRfiStatus.INSPECTED_BY_CON

            );

        }

        // ====================================================

        // SAVE INSPECTION

        // ====================================================

        inspectionRepository.save(

                inspection

        );

     // ====================================================

     // SAVE MEASUREMENTS ONLY FOR CON

     // ====================================================

     if (

             "CON".equalsIgnoreCase(deptFk)

                     &&

             !measurementEntities.isEmpty()

     ) {

         measurementsRepository.saveAll(

                 measurementEntities

         );

     }

        // ====================================================

        // SAVE RFI

        // ====================================================

        rfiRepository.save(rfi);

        // ====================================================

        // RESULT

        // ====================================================

        return "Engg".equalsIgnoreCase(deptFk)

                ? InspectionSubmitResult.ENGINEER_SUCCESS

                : InspectionSubmitResult.CONTRACTOR_SUCCESS;

    }


	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	


	
//	@Transactional
//	public InspectionSubmitResult finalizeInspection(
//	        RFIInspectionRequestDTO dto,
//	        MultipartFile selfie,
//	        MultipartFile testDocument,
//	        List<MultipartFile> supportingFiles,
//	        String deptFk,
//	        String userName,
//	        String userId) throws Exception {
//
//	    RFI rfi = rfiRepository.findById(dto.getRfiId())
//	            .orElseThrow(() ->
//	                    new RuntimeException(
//	                            "RFI not found with ID: " + dto.getRfiId()
//	                    )
//	            );
//
//	    RFIInspectionDetails inspection;
//	    RFIInspectionDetails conInspection;
//
//	    String deptFkPar =
//	            (deptFk != null && deptFk.equalsIgnoreCase("Engg"))
//	                    ? "Engg"
//	                    : "CON";
//
//	    // ====================================================
//	    // GET INSPECTION
//	    // ====================================================
//
//	    if (dto.getInspectionId() == null) {
//
//	        inspection = inspectionRepository
//	                .findByRfiAndUploadedBy(rfi, deptFkPar)
//	                .orElse(new RFIInspectionDetails());
//
//	        inspection.setRfi(rfi);
//
//	    } else {
//
//	        inspection = inspectionRepository
//	                .findById(dto.getInspectionId())
//	                .orElseThrow(() ->
//	                        new RuntimeException(
//	                                "Inspection not found with ID: "
//	                                        + dto.getInspectionId()
//	                        )
//	                );
//	    }
//
//	    // ====================================================
//	    // GET CONTRACTOR INSPECTION
//	    // ====================================================
//
//	    conInspection = inspectionRepository
//	            .findByRfiAndUploadedBy(rfi, "CON")
//	            .orElse(new RFIInspectionDetails());
//
//	    // ====================================================
//	    // SET UPLOADED BY
//	    // ====================================================
//
//	    if ("Engg".equalsIgnoreCase(deptFk)) {
//	        inspection.setUploadedBy("Engg");
//	    } else {
//	        inspection.setUploadedBy("CON");
//	    }
//
//	    // ====================================================
//	    // BASIC INSPECTION DETAILS
//	    // ====================================================
//
//	    inspection.setDateOfInspection(LocalDate.now());
//	    inspection.setTimeOfInspection(LocalTime.now());
//
//	    if (dto.getInspectionMode() != null) {
//	        rfi.setInspectionMode(dto.getInspectionMode());
//	    }
//
//	    if (dto.getLocation() != null) {
//	        inspection.setLocation(dto.getLocation());
//	    }
//
//	    if (dto.getChainage() != null) {
//	        inspection.setChainage(dto.getChainage());
//	    }
//
//	    if (dto.getInspectionStatus() != null) {
//	        inspection.setInspectionStatus(
//	                dto.getInspectionStatus()
//	        );
//	    }
//
//	    if (dto.getTestInsiteLab() != null) {
//	        inspection.setTestInsiteLab(
//	                dto.getTestInsiteLab()
//	        );
//	    }
//
//	    if (dto.getEngineerRemarks() != null) {
//	        inspection.setEngineerRemarks(
//	                dto.getEngineerRemarks()
//	        );
//	    }
//
//	    if (dto.getDescriptionEnclosure() != null) {
//	        inspection.setDescriptionEnclosure(
//	                dto.getDescriptionEnclosure()
//	        );
//	    }
//
//	    // ====================================================
//	    // SELFIE
//	    // ====================================================
//
//	    if (selfie != null && !selfie.isEmpty()) {
//	        inspection.setSelfiePath(
//	                saveFile(selfie)
//	        );
//	    }
//
//	    // ====================================================
//	    // TEST DOCUMENT
//	    // ====================================================
//
//	    if (testDocument != null && !testDocument.isEmpty()) {
//
//	        inspection.setTestSiteDocuments(
//	                saveFileTestReport(
//	                        dto.getRfiId(),
//	                        dto.getInspectionStatus(),
//	                        testDocument
//	                )
//	        );
//	    }
//
//	    // ====================================================
//	    // SUPPORTING DOCUMENTS
//	    // ====================================================
//
//	    if (
//	            supportingFiles != null
//	                    &&
//	            !supportingFiles.isEmpty()
//	                    &&
//	            dto.getSupportingDescriptions() != null
//	    ) {
//
//	        List<SupportingDoc> existingDocs =
//	                new ArrayList<>();
//
//	        // Load existing documents
//	        if (
//	                inspection.getSupportingDocuments() != null
//	                        &&
//	                !inspection.getSupportingDocuments().isEmpty()
//	        ) {
//
//	            ObjectMapper mapper =
//	                    new ObjectMapper();
//
//	            existingDocs = new ArrayList<>(
//	                    Arrays.asList(
//	                            mapper.readValue(
//	                                    inspection.getSupportingDocuments(),
//	                                    SupportingDoc[].class
//	                            )
//	                    )
//	            );
//	        }
//
//	        // Save new files
//	        for (int i = 0; i < supportingFiles.size(); i++) {
//
//	            MultipartFile file =
//	                    supportingFiles.get(i);
//
//	            String description =
//	                    dto.getSupportingDescriptions().get(i);
//
//	            String savedPath =
//	                    saveSupportingFile(
//	                            dto.getRfiId(),
//	                            file
//	                    );
//
//	            existingDocs.add(
//	                    new SupportingDoc(
//	                            savedPath,
//	                            description
//	                    )
//	            );
//	        }
//
//	        // Save updated JSON
//	        ObjectMapper mapper =
//	                new ObjectMapper();
//
//	        inspection.setSupportingDocuments(
//	                mapper.writeValueAsString(
//	                        existingDocs
//	                )
//	        );
//
//	        inspection.setDocumentsDescription(
//	                existingDocs.stream()
//	                        .map(
//	                                SupportingDoc::getDocumentsDescription
//	                        )
//	                        .collect(
//	                                Collectors.joining(",")
//	                        )
//	        );
//	    }
//
//
//	 // ====================================================
//	 // MEASUREMENTS
//	 // ====================================================
//
//	 List<Measurements> measurementEntities = new ArrayList<>();
//
//	 if (
//	         "CON".equalsIgnoreCase(deptFk)
//	                 &&
//	         dto.getMeasurements() != null
//	 ) {
//
//	     // ====================================================
//	     // DELETE EXISTING MEASUREMENTS FOR THIS RFI
//	     // ====================================================
//
//	     measurementsRepository.deleteByRfiId(
//	             dto.getRfiId()
//	     );
//
//	     // ====================================================
//	     // CREATE CURRENT MEASUREMENTS
//	     // ====================================================
//
//	     for (MeasurementDTO mDto : dto.getMeasurements()) {
//
//	         if (mDto == null) {
//	             continue;
//	         }
//
//	         Measurements measurement = new Measurements();
//
//	         // ====================================================
//	         // RFI RELATION
//	         // ====================================================
//
//	         measurement.setRfi(rfi);
//
//	         // ====================================================
//	         // ACTIVITY DETAILS
//	         // ====================================================
//
//	         measurement.setActivityIdFk(
//	                 mDto.getActivityIdFk()
//	         );
//
//	         measurement.setActivityName(
//	                 mDto.getActivityName()
//	         );
//
//	         // ====================================================
//	         // MEASUREMENT DETAILS
//	         // ====================================================
//
//	         measurement.setMeasurementType(
//	                 mDto.getMeasurementType()
//	         );
//
//	         measurement.setLength(
//	                 mDto.getL()
//	         );
//
//	         measurement.setBreadth(
//	                 mDto.getB()
//	         );
//
//	         measurement.setHeight(
//	                 mDto.getH()
//	         );
//
//	         measurement.setWeight(
//	                 mDto.getWeight()
//	         );
//
//	         measurement.setUnits(
//	                 mDto.getUnits()
//	         );
//
//	         measurement.setNoOfItems(
//	                 mDto.getNo()
//	         );
//
//	         measurement.setTotalQty(
//	                 mDto.getTotalQty()
//	         );
//
//	         measurementEntities.add(measurement);
//	     }
//	 }
//	    
//	    
//
//	    // ====================================================
//	    // WORK STATUS
//	    // ====================================================
//
//	    inspection.setWorkStatus(
//	            InspectionWorkFlowStatus.SUBMITTED
//	    );
//
//	    if (userName != null && !userName.isEmpty()) {
//	        inspection.setSubmittedBy(userName);
//	    }
//
//	    // ====================================================
//	    // ENGINEER SUBMISSION
//	    // ====================================================
//
//	    if ("Engg".equalsIgnoreCase(deptFk)) {
//
//	        if (
//	                dto.getInspectionStatus() != null
//	                        &&
//	                dto.getInspectionStatus()
//	                        .toString()
//	                        .equalsIgnoreCase("Rejected")
//	        ) {
//
//	            rfi.setEngineerSubmittedOn(
//	                    LocalDateTime.now()
//	            );
//
//	            rfi.setStatus(
//	                    EnumRfiStatus.INSPECTION_DONE
//	            );
//
//	        } else if (
//	                dto.getInspectionStatus() != null
//	                        &&
//	                dto.getInspectionStatus()
//	                        .toString()
//	                        .equalsIgnoreCase(
//	                                "Returned_For_Rectification"
//	                        )
//	        ) {
//
//	            rfi.setStatus(
//	                    EnumRfiStatus.UNDER_CON_RECTIFICATION
//	            );
//
//	            rfi.setEStatus(
//	                    ESignStatus.CON_PENDING
//	            );
//
//	            conInspection.setRectifyMessage(
//	                    dto.getEngineerRemarks()
//	            );
//
//	            conInspection.setWorkStatus(
//	                    InspectionWorkFlowStatus.draft
//	            );
//
//	            inspection.setWorkStatus(
//	                    InspectionWorkFlowStatus.draft
//	            );
//
//	            inspectionRepository.save(
//	                    conInspection
//	            );
//
//	        } else {
//
//	            if (
//	                    rfi.getRfiRequired() != null
//	                            &&
//	                    rfi.getRfiRequired()
//	                            .equalsIgnoreCase("No")
//	            ) {
//
//	                rfi.setStatus(
//	                        EnumRfiStatus.INSPECTION_DONE
//	                );
//
//	            } else {
//
//	                rfi.setStatus(
//	                        EnumRfiStatus.INSPECTED_BY_AE
//	                );
//	            }
//
//	            rfi.setEngineerSubmittedOn(
//	                    LocalDateTime.now()
//	            );
//
//	            // ====================================================
//	            // ADD P6 ACTIVITY PROGRESS
//	            //
//	            // Measurements were entered by CON.
//	            // Engineer only triggers the P6 progress update.
//	            // ====================================================
//
//	            inspectionRepository.addP6ActivityProgress(
//	                    rfi.getDateOfSubmission(),
//	                    LocalDateTime.now(),
//	                    userId,
//	                    rfi.getId()
//	            );
//	        }
//
//	    }
//
//	    // ====================================================
//	    // CONTRACTOR SUBMISSION
//	    // ====================================================
//
//	    else {
//
//	        rfi.setContractorSubmittedOn(
//	                LocalDateTime.now()
//	        );
//
//	        rfi.setStatus(
//	                EnumRfiStatus.INSPECTED_BY_CON
//	        );
//	    }
//
//	    // ====================================================
//	    // SAVE INSPECTION
//	    // ====================================================
//
//	    inspectionRepository.save(
//	            inspection
//	    );
//
//	 // ====================================================
//	 // SAVE MEASUREMENTS ONLY FOR CON
//	 // ====================================================
//
//	 if (
//	         "CON".equalsIgnoreCase(deptFk)
//	                 &&
//	         !measurementEntities.isEmpty()
//	 ) {
//	     measurementsRepository.saveAll(
//	             measurementEntities
//	     );
//	 }
//
//	    // ====================================================
//	    // SAVE RFI
//	    // ====================================================
//
//	    rfiRepository.save(rfi);
//
//	    // ====================================================
//	    // RESULT
//	    // ====================================================
//
//	    return "Engg".equalsIgnoreCase(deptFk)
//	            ? InspectionSubmitResult.ENGINEER_SUCCESS
//	            : InspectionSubmitResult.CONTRACTOR_SUCCESS;
//	}
	
	

	@Override
	public String UploadSiteImage(MultipartFile siteImage, Long rfiId, String deptFk) {

		if (siteImage == null || siteImage.isEmpty()) {
			throw new RuntimeException("No site image provided for upload.");
		}

		String deptFkPar = "Engg".equalsIgnoreCase(deptFk) ? "Engg" : "CON";

		RFI rfi = rfiRepository.findById(rfiId)
				.orElseThrow(() -> new RuntimeException("RFI not found with ID: " + rfiId));

		if ((EnumRfiStatus.INSPECTION_DONE).equals(rfi.getStatus())) {
			return "Upload Failed, Inspection Closed!";
		}

		if ((EnumRfiStatus.VALIDATION_PENDING).equals(rfi.getStatus())) {
			return "Upload Failed, Inspection under validation process!";
		}

		if ("Engg".equals(deptFkPar)) {
			if (rfi.getStatus() == EnumRfiStatus.INSPECTED_BY_AE || rfi.getStatus() == EnumRfiStatus.INSPECTION_DONE) {
				return "Upload Failed, Inspection Already Submitted!";
			}
		} else {
			if (rfi.getStatus() == EnumRfiStatus.INSPECTED_BY_CON || rfi.getStatus() == EnumRfiStatus.INSPECTION_DONE) {
				return "Upload Failed, Inspection Already Submitted!";
			}
		}

		RFIInspectionDetails inspection = inspectionRepository.findByRfiIdAndUploadedBy(rfiId, deptFkPar)
				.orElseGet(() -> {
					RFIInspectionDetails newInspection = new RFIInspectionDetails();
					newInspection.setRfi(rfi);
					newInspection.setUploadedBy(deptFkPar);
					return newInspection;
				});
		String newFilePath = saveFile(siteImage);

		inspection.setWorkStatus(InspectionWorkFlowStatus.draft);
		if (inspection.getSiteImage() != null && !inspection.getSiteImage().isEmpty()) {
			inspection.setSiteImage(inspection.getSiteImage() + "," + newFilePath);
		} else {
			inspection.setSiteImage(newFilePath);
		}

		if ("Engg".equals(deptFkPar) && rfi.getStatus() != EnumRfiStatus.AE_INSP_ONGOING) {
			rfi.setStatus(EnumRfiStatus.AE_INSP_ONGOING);
		} else if ("CON".equals(deptFkPar) && rfi.getStatus() != EnumRfiStatus.CON_INSP_ONGOING) {
			rfi.setStatus(EnumRfiStatus.CON_INSP_ONGOING);
		}

		inspectionRepository.save(inspection);
		rfiRepository.save(rfi);

		return "? Site image uploaded successfully for RFI ID " + rfiId + ".";
	}
	
	
	
	@Override
	public String deleteSiteImgage(long rfiId, String siteImage, String uploadedBy) {

		if (siteImage == null || siteImage.trim().isEmpty()) {
			throw new RuntimeException("No site image selected for deletion.");
		}

		RFI rfi = rfiRepository.findById(rfiId)
				.orElseThrow(() -> new RuntimeException("RFI not found with ID: " + rfiId));

		if (rfi.getStatus() == EnumRfiStatus.INSPECTION_DONE) {
			return "Delete Failed, Inspection Closed!";
		}

		if (rfi.getStatus() == EnumRfiStatus.VALIDATION_PENDING) {
			return "Delete Failed, Inspection under validation process!";
		}

		if (rfi.getStatus() == EnumRfiStatus.INSPECTED_BY_AE
				|| rfi.getStatus() == EnumRfiStatus.INSPECTED_BY_CON) {
			return "Delete Failed, Inspection Already Submitted!";
		}

		Optional<String> siteImagesOpt =
				inspectionRepository.getSiteImagesFilepath(rfiId, uploadedBy);

		if (!siteImagesOpt.isPresent() || siteImagesOpt.get().trim().isEmpty()) {
			return "No images found to delete.";
		}

		String siteImages = siteImagesOpt.get();

		List<String> imageList = new ArrayList<>(
				Arrays.asList(siteImages.split(",")));

		boolean removed = imageList.removeIf(img ->
				img.trim().equals(siteImage.trim()));

		if (!removed) {
			return "Image not found!";
		}

		String updatedImages = String.join(",", imageList);

		inspectionRepository.updateSiteImages(
				rfiId,
				uploadedBy,
				updatedImages.isEmpty() ? null : updatedImages
		);

		// ?? OPTIONAL: delete physical file
//		deletePhysicalFile(siteImage);

		return "Site image deleted successfully.";
	}

	
	
	

	@Override
	public List<RFIInspectionRequestDTO> getInspectionsByRfiId(Long rfiId, String deptFk) {
		List<RFIInspectionDetails> inspections = inspectionRepository.findAllByRfiId(rfiId);

		if (inspections.isEmpty()) {
			return Collections.emptyList();
		}

		List<RFIInspectionDetails> contractorRows = inspections.stream()
				.filter(ins -> !"Engg".equalsIgnoreCase(ins.getUploadedBy())).toList();

		List<RFIInspectionDetails> engineerRows = inspections.stream()
				.filter(ins -> "Engg".equalsIgnoreCase(ins.getUploadedBy())).toList();

		List<RFIInspectionRequestDTO> result = new ArrayList<>();

		contractorRows.forEach(c -> {
		    RFIInspectionRequestDTO dto = convertToFullDTO(c);

		    engineerRows.forEach(e -> {
		        // merge engineer remarks
		        if (e.getEngineerRemarks() != null) {
		            if (dto.getEngineerRemarks() == null)
		                dto.setEngineerRemarks(e.getEngineerRemarks());
		            else
		                dto.setEngineerRemarks(dto.getEngineerRemarks() + " | " + e.getEngineerRemarks());
		        }

		        // merge lab test field
		        if (e.getTestInsiteLab() != null && dto.getTestInsiteLab() == null) {
		            dto.setTestInsiteLab(e.getTestInsiteLab());
		        }

		        //  MERGE ENGINEER SUPPORTING DOCUMENTS HERE
		        try {
		            ObjectMapper mapper = new ObjectMapper();
		            if (e.getSupportingDocuments() != null) {
		                List<SupportingDoc> engineerDocs =
		                    Arrays.asList(mapper.readValue(e.getSupportingDocuments(), SupportingDoc[].class));

		                // merge file paths
		                List<String> newFiles = engineerDocs.stream().map(SupportingDoc::getFilePath).toList();
		                List<String> mergedFiles = dto.getSupportingFiles() != null
		                        ? new ArrayList<>(dto.getSupportingFiles())
		                        : new ArrayList<>();

		                mergedFiles.addAll(newFiles);
		                dto.setSupportingFiles(mergedFiles);

		                // merge descriptions
		                List<String> newDescs = engineerDocs.stream().map(SupportingDoc::getDocumentsDescription).toList();
		                List<String> mergedDescs = dto.getSupportingDescriptions() != null
		                        ? new ArrayList<>(dto.getSupportingDescriptions())
		                        : new ArrayList<>();

		                mergedDescs.addAll(newDescs);
		                dto.setSupportingDescriptions(mergedDescs);
		            }
		        } catch (Exception ex) {
		            ex.printStackTrace();
		        }

		    });

		    result.add(dto);
		});

		if (contractorRows.isEmpty()) {
			engineerRows.forEach(e -> result.add(convertToFullDTO(e)));
		}

		return result;
	}

	private RFIInspectionRequestDTO convertToFullDTO(
	        RFIInspectionDetails inspection) {

	    RFIInspectionRequestDTO dto =
	            new RFIInspectionRequestDTO();

	    dto.setRfiId(
	            inspection.getRfi().getId()
	    );

	    dto.setInspectionId(
	            inspection.getId()
	    );

	    dto.setLocation(
	            inspection.getLocation()
	    );

	    dto.setChainage(
	            inspection.getChainage()
	    );

	    dto.setInspectionStatus(
	            inspection.getInspectionStatus() != null
	                    ? inspection.getInspectionStatus()
	                    : null
	    );

	    dto.setUploadedBy(
	            inspection.getUploadedBy()
	    );

	    dto.setEngineerRemarks(
	            inspection.getEngineerRemarks()
	    );

	    dto.setTestInsiteLab(
	            inspection.getTestInsiteLab()
	    );

	    dto.setDescriptionEnclosure(
	            inspection.getDescriptionEnclosure()
	    );

	    // ====================================================
	    // DECODE SUPPORTING DOCUMENTS JSON
	    // ====================================================

	    if (inspection.getSupportingDocuments() != null) {

	        try {

	            ObjectMapper mapper =
	                    new ObjectMapper();

	            List<SupportingDoc> docs =
	                    Arrays.asList(
	                            mapper.readValue(
	                                    inspection.getSupportingDocuments(),
	                                    SupportingDoc[].class
	                            )
	                    );

	            // Extract file paths
	            dto.setSupportingFiles(
	                    docs.stream()
	                            .map(SupportingDoc::getFilePath)
	                            .toList()
	            );

	            // Extract descriptions
	            dto.setSupportingDescriptions(
	                    docs.stream()
	                            .map(SupportingDoc::getDocumentsDescription)
	                            .toList()
	            );

	        } catch (Exception ex) {

	            ex.printStackTrace();
	        }
	    }

	    // ====================================================
	    // FETCH ALL MEASUREMENTS
	    // ====================================================

	    List<Measurements> measurements =
	            measurementsRepository.findByRfiId(
	                    inspection.getRfi().getId()
	            );

	    if (measurements != null && !measurements.isEmpty()) {

	        List<MeasurementDTO> measurementDTOs =
	                measurements.stream()
	                        .map(m -> new MeasurementDTO(
	                                m.getMeasurementType(),
	                                m.getLength(),
	                                m.getBreadth(),
	                                m.getHeight(),
	                                m.getWeight(),
	                                m.getUnits(),
	                                m.getNoOfItems(),
	                                m.getTotalQty(),
	                                m.getActivityIdFk(),
	                                m.getActivityName()
	                        ))
	                        .toList();

	        dto.setMeasurements(
	                measurementDTOs
	        );
	    }

	    return dto;
	}

	public boolean removeSupportingFileByRfiId(Long rfiId, String fileName) throws IOException {
		// Fetch inspections for this RFI
		List<RFIInspectionDetails> inspections = inspectionRepository.findAllByRfiId(rfiId);
		boolean removed = false;

		for (RFIInspectionDetails insp : inspections) {
			if (insp.getSupportingDocuments() != null && !insp.getSupportingDocuments().isEmpty()) {
				ObjectMapper mapper = new ObjectMapper();
				List<SupportingDoc> docs = new ArrayList<>(
						Arrays.asList(mapper.readValue(insp.getSupportingDocuments(), SupportingDoc[].class)));

				Iterator<SupportingDoc> iter = docs.iterator();
				while (iter.hasNext()) {
					SupportingDoc doc = iter.next();
					// Match by filename
					if (doc.getFilePath().endsWith(fileName)) {
						// Delete physical file
						File file = new File(doc.getFilePath());
						if (file.exists())
							file.delete();
						iter.remove();
						removed = true;
					}
				}

				// Save updated supporting documents back
				insp.setSupportingDocuments(mapper.writeValueAsString(docs));
				inspectionRepository.save(insp);
			}
		}

		return removed;
	}
	
	@Override
	public List<SupportingDocDTO> getSupportingFilesByRfiId(Long rfiId) throws Exception {

	    List<RFIInspectionDetails> inspections = inspectionRepository.findAllByRfiId(rfiId);
	    List<SupportingDocDTO> result = new ArrayList<>();

	    ObjectMapper mapper = new ObjectMapper();

	    for (RFIInspectionDetails insp : inspections) {
	        if (insp.getSupportingDocuments() != null && !insp.getSupportingDocuments().isEmpty()) {

	            List<SupportingDoc> docs = Arrays.asList(
	                    mapper.readValue(insp.getSupportingDocuments(), SupportingDoc[].class));

	            for (SupportingDoc doc : docs) {

	                String fileName = doc.getFilePath(); // because you saved only filename

	                result.add(new SupportingDocDTO(
	                        fileName,
	                        doc.getDocumentsDescription(),
	                        "/api/rfi/supporting-docs/" + fileName
	                ));
	            }
	        }
	    }

	    return result;
	}


	private String saveFile(MultipartFile file) {
	    if (file.isEmpty()) {
	        throw new IllegalArgumentException("Cannot save empty file");
	    }

	    try {
	        Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
	        Files.createDirectories(dirPath);

	        String originalFilename = Path.of(file.getOriginalFilename())
	                .getFileName()
	                .toString();

	        String safeFilename = originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");

	        String newFileName = UUID.randomUUID() + "_" + safeFilename;

	        Path targetPath = dirPath.resolve(newFileName);

	        Files.copy(
	                file.getInputStream(),
	                targetPath,
	                StandardCopyOption.REPLACE_EXISTING
	        );

	        return targetPath.toString();

	    } catch (IOException ex) {
	        throw new RuntimeException("Failed to store file: " + ex.getMessage(), ex);
	    }
	}
	
	private String saveFileTestReport(Long rfiId, InspectionStatus reportType, MultipartFile file) {
		if (file.isEmpty()) {
			throw new IllegalArgumentException("Cannot save empty file");
		}
		try {
			Path dirPath = Paths.get(rfiTestReportUploadDir).toAbsolutePath().normalize();
			Files.createDirectories(dirPath);

			String newFileName = "RFI_"+rfiId+"_"+reportType+"_report_"+ System.currentTimeMillis()+ ".pdf";
			Path targetPath = dirPath.resolve(newFileName);

			Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

			return rfiTestReportUploadDir + "/" + newFileName;
		} catch (IOException ex) {
			throw new RuntimeException("Failed to store test report file : " + ex.getMessage(), ex);
		}
	}
	
	


	private String saveSupportingFile(Long rfiId, MultipartFile file) throws IOException {
		Path dirPath = Paths.get(supportingDocsUploadDir).toAbsolutePath().normalize();

		if (!Files.exists(dirPath)) {
			Files.createDirectories(dirPath);
		}

		String filename ="RFI_"+ rfiId +"_"+ "supporting_docs_"+ System.currentTimeMillis()+".pdf";
		Path filePath = dirPath.resolve(filename);

		Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

		return filename; 
	}

// hepler function for submiRfi to send for validation by Engineer Only	
	@Transactional
	public boolean sendRfiForValidation(Long rfiId) {
		Optional<RfiStatusProjection> rfiProjOpt = rfiRepository.findStatusById(rfiId);

		if (rfiProjOpt.isPresent()) {
			RfiStatusProjection rfi = rfiProjOpt.get();

			if (!EnumRfiStatus.INSPECTED_BY_AE.name().equalsIgnoreCase(rfi.getStatus())) {
				return false;
			}
			RFI fullRfi = rfiRepository.findById(rfi.getId()).orElseThrow(() -> new RuntimeException("RFI not found"));
			fullRfi.setStatus(EnumRfiStatus.VALIDATION_PENDING);

			RfiValidation validation = new RfiValidation();
			validation.setRfi(fullRfi);
			validation.setSentForValidationAt(LocalDateTime.now());

//			fullRfi.setRfiValidation(validation);

			rfiRepository.save(fullRfi);

			return true;
		}
		return false;
	}

	@Override
	public ResponseEntity<byte[]> generateSiteImagesPdf(Long id, String uploadedBy) throws IOException {

	    List<String> imagePathRows;
	    if ("Regular User".equals(uploadedBy)) {
	        imagePathRows = inspectionRepository.findSiteImagesByIdAndUploadedByClient(id);
	    } else {
	        imagePathRows = inspectionRepository.findSiteImagesByIdAndUploadedByContractor(id);
	    }

	    if (imagePathRows == null || imagePathRows.isEmpty()) {
	        return ResponseEntity.notFound().build();
	    }

	    List<String> allPaths = imagePathRows.stream()
	            .filter(Objects::nonNull)
	            .flatMap(row -> Arrays.stream(row.split(",")))
	            .map(String::trim)
	            .filter(path -> !path.isEmpty())
	            .collect(Collectors.toList());

	    if (allPaths.isEmpty()) {
	        return ResponseEntity.notFound().build();
	    }

	    String title = "Images Uploaded by the "
	            + ("Contractor".equalsIgnoreCase(uploadedBy) ? "Contractor" : "Client");

	    ByteArrayOutputStream baos = new ByteArrayOutputStream();

	    PdfWriter writer = new PdfWriter(baos);
	    PdfDocument pdfDocument = new PdfDocument(writer);
	    Document document = new Document(pdfDocument);

	    Paragraph heading = new Paragraph(title)
	            .setBold()
	            .setFontSize(14)
	            .setTextAlignment(TextAlignment.CENTER);

	    document.add(heading);
	    document.add(new Paragraph(" "));

	    for (String path : allPaths) {
	        try {
	            Image img = new Image(ImageDataFactory.create(path));
	            img.setAutoScale(true);
	            img.setHorizontalAlignment(HorizontalAlignment.CENTER);

	            document.add(img);
	            document.add(new Paragraph(" "));
	        } catch (Exception e) {
	            document.add(new Paragraph("Could not load image: " + path));
	        }
	    }

	    document.close();

	    String filename = title.replace(" ", "_") + ".pdf";

	    return ResponseEntity.ok()
	            .header(HttpHeaders.CONTENT_DISPOSITION,
	                    "attachment; filename=\"" + filename + "\"")
	            .contentType(MediaType.APPLICATION_PDF)
	            .body(baos.toByteArray());
	}

	@Override
	public boolean SaveTxnIdSetEStatusCon(String txnId, Long rfiId, ESignStatus status) {
	    String sql = "UPDATE rfi_data SET txn_id = ?, e_sign_status = ?, contractor_submitted_date = CURRENT_DATE WHERE id = ?";
	    int rowsUpdated = jdbcTemplate.update(sql, txnId, status.name(), rfiId);
	    return rowsUpdated > 0;
	}

	@Override
	public boolean SaveEngStatus(Long rfiId, ESignStatus status) {
		String sql = "UPDATE rfi_data SET e_sign_status= ? WHERE id = ?";
		int rowsUpdated = jdbcTemplate.update(sql, status.name(), rfiId);
		return rowsUpdated > 0;
	}

	@Override
	public void saveESignStatusCon(ESignStatus status, String txnID) {
		String sql = "UPDATE rfi_data SET e_sign_status = ?, contractor_submitted_date = CURDATE() "
				+ "WHERE txn_id = ?";
		jdbcTemplate.update(sql, status.name(), txnID);
	}

	@Override
	public void saveESignStatusEngg(ESignStatus status, String txnID) {
		String sql = "UPDATE rfi_data SET e_sign_status = ?, engineer_submitted_date = CURDATE() "
				+ "WHERE txn_id = ? ";
		jdbcTemplate.update(sql, status.name(), txnID);
	}

	@Override
	public ESignStatus getEsignStatusEngg(Long rfiId) {
		String sql = "SELECT e_sign_status FROM rfi_data WHERE id = ?";
		try {
			String status = jdbcTemplate.queryForObject(sql, new Object[] { rfiId }, String.class);
			return status != null ? ESignStatus.valueOf(status) : ESignStatus.CON_PENDING;
		} catch (EmptyResultDataAccessException e) {
			// No record found ? treat as PENDING
			return ESignStatus.CON_PENDING;
		}
	}

	@Override
	public RFI getRFIIdTxnId(String espTxnID, String User) {
		System.out.println("Executing query for txn_id: " + espTxnID);

		// 1?? Update date first
		if ("Contractor".equalsIgnoreCase(User)) {
			String updateSql = "UPDATE rfi_data SET contractor_submitted_date = NOW() WHERE txn_id = ?";
			int rowsAffected = jdbcTemplate.update(updateSql, espTxnID);
			System.out.println("Contractor submitted date updated. Rows affected: " + rowsAffected);
		} else if ("Engineer".equalsIgnoreCase(User)) {
			String updateSql = "UPDATE rfi_data SET engineer_submitted_date = NOW() WHERE txn_id = ?";
			int rowsAffected = jdbcTemplate.update(updateSql, espTxnID);
			System.out.println("Engineer submitted date updated. Rows affected: " + rowsAffected);
		}

		// 2?? Fetch the updated RFI
		String selectSql = "SELECT rfi_id, id, txn_id, created_by, contractor_submitted_date, engineer_submitted_date "
				+ "FROM rfi_data WHERE txn_id = ?";

		try {
			return jdbcTemplate.queryForObject(selectSql, new Object[] { espTxnID }, (rs, rowNum) -> {
				RFI rfiDetails = new RFI();
				rfiDetails.setId(rs.getLong("id"));
				rfiDetails.setRfi_Id(rs.getString("rfi_id"));
				rfiDetails.setTxn_id(rs.getString("txn_id"));
				rfiDetails.setCreatedBy(rs.getString("created_by"));

				java.sql.Date contractorDate = rs.getDate("contractor_submitted_date");
				java.sql.Date engineerDate = rs.getDate("engineer_submitted_date");

				rfiDetails.setContractor_submitted_date(contractorDate != null ? contractorDate.toLocalDate() : null);
				rfiDetails.setEngineer_submitted_date(engineerDate != null ? engineerDate.toLocalDate() : null);

				System.out.println("engineer date after update: " + rfiDetails.getEngineer_submitted_date());

				return rfiDetails;
			});
		} catch (EmptyResultDataAccessException e) {
			System.out.println("No RFI record found for txn_id: " + espTxnID);
			return null;
		}
	}
	
	@Override
	public RFI updateRFIIdTxnId(String espTxnID, String filePath, String User) {
		System.out.println("Executing query for txn_id: " + espTxnID);

		// 1?? Update date first
		if ("Contractor".equalsIgnoreCase(User)) {
			String updateSql = "UPDATE rfi_data SET contractor_submitted_date = NOW() WHERE txn_id = ?";
			int rowsAffected = jdbcTemplate.update(updateSql, espTxnID);
			System.out.println("Contractor submitted date updated. Rows affected: " + rowsAffected);
		} else if ("Engineer".equalsIgnoreCase(User)) {
			String updateSql = "UPDATE rfi_data SET engineer_submitted_date = NOW(), e_signed_file_path = ? WHERE txn_id = ?";
			int rowsAffected = jdbcTemplate.update(updateSql, filePath,  espTxnID);
			System.out.println("Engineer submitted date updated. Rows affected: " + rowsAffected);
		}

		// 2?? Fetch the updated RFI
		String selectSql = "SELECT rfi_id, id, txn_id, created_by, contractor_submitted_date, engineer_submitted_date "
				+ "FROM rfi_data WHERE txn_id = ?";

		try {
			return jdbcTemplate.queryForObject(selectSql, new Object[] { espTxnID }, (rs, rowNum) -> {
				RFI rfiDetails = new RFI();
				rfiDetails.setId(rs.getLong("id"));
				rfiDetails.setRfi_Id(rs.getString("rfi_id"));
				rfiDetails.setTxn_id(rs.getString("txn_id"));
				rfiDetails.setCreatedBy(rs.getString("created_by"));

				java.sql.Date contractorDate = rs.getDate("contractor_submitted_date");
				java.sql.Date engineerDate = rs.getDate("engineer_submitted_date");

				rfiDetails.setContractor_submitted_date(contractorDate != null ? contractorDate.toLocalDate() : null);
				rfiDetails.setEngineer_submitted_date(engineerDate != null ? engineerDate.toLocalDate() : null);

				System.out.println("engineer date after update: " + rfiDetails.getEngineer_submitted_date());

				return rfiDetails;
			});
		} catch (EmptyResultDataAccessException e) {
			System.out.println("No RFI record found for txn_id: " + espTxnID);
			return null;
		}
	}

	@Override
	public String getLastTxnIdForRfi(Long rfiId) {
		String sql = "SELECT txn_id FROM rfi_data WHERE id = ?";
		try {
			return jdbcTemplate.queryForObject(sql, new Object[] { rfiId }, String.class);
		} catch (EmptyResultDataAccessException e) {
			return null; // no txnId found
		}
	}

	public RFIInspectionDetails getLatestInspectionByRfiId(Long rfiId) {
		return inspectionRepository.findTopByRfi_IdOrderByIdDesc(rfiId).orElse(null);
	}

	@Override
	public String getTxnId(Long rfiId) {
		String sql = "SELECT txn_id FROM rfi_data WHERE id = ?";
		try {
			String txn_id = jdbcTemplate.queryForObject(sql, new Object[] { rfiId }, String.class);
			return txn_id;
		} catch (EmptyResultDataAccessException e) {
			return null;
		}
	}
	
	@Override
	public Map<String, String> getFileNameAndEsignStatus(String txnId) {

	    String sql = "SELECT e_signed_file_path, e_sign_status FROM rfi_data WHERE txn_id = ?";
	    Map<String, String> res = new HashMap<>();

	    try {
	        Map<String, Object> result = jdbcTemplate.queryForMap(sql, txnId);

	        res.put("e_sign_status", result.get("e_sign_status") != null ? result.get("e_sign_status").toString() : null);
	        res.put("e_signed_file_path", result.get("e_signed_file_path") != null ? result.get("e_signed_file_path").toString() : null);

	        return res;

	    } catch (EmptyResultDataAccessException e) {
	        return res;
	    }
	}
	
	@Override
	@Transactional
	public String uploadAttachment(
	        Long rfiId,
	        String description,
	        MultipartFile file,
	        String userId) {

	    try {

	        String EsignedFileName = "";

	        if (file == null || file.isEmpty()) {
	            return "File is required!";
	        }

	        Optional<RFI> optRfi = rfiRepository.findById(rfiId);

	        if (optRfi.isEmpty()) {
	            return "Invalid RFI ID: " + rfiId;
	        }

	        RFI rfi = optRfi.get();

	        String txnId = rfi.getTxn_id();

	        if (txnId == null || txnId.trim().isEmpty()) {
	            return "Txn Id not found! to Fetch Signed PDF!";
	        }

	        if (rfi.getESignedFilePath() != null) {
	            EsignedFileName = rfi.getESignedFilePath();
	        } else {
	            return "Signed Pdf Not Found!";
	        }

	        String serverPdfPath =
	                Paths.get(pdfStoragePath, EsignedFileName).toString();

	        File finalPdf = new File(serverPdfPath);

	        if (!finalPdf.exists()) {
	            return "Server PDF not found at: "
	                    + finalPdf.getAbsolutePath();
	        }

	        String attachmentFilePath =
	                fileStorageService.saveFileAttachment(rfiId, file);

	        File uploadedFile = new File(attachmentFilePath);

	        String finalFileName = uploadedFile.getName();

	        if (!uploadedFile.exists()) {
	            return "Uploaded file not found after saving: "
	                    + uploadedFile.getAbsolutePath();
	        }

	        Path tempMerged =
	                Files.createTempFile("merged_attachment_", ".pdf");

	        PDFMergerUtility merger = new PDFMergerUtility();

	        merger.addSource(finalPdf);
	        merger.addSource(uploadedFile);

	        merger.setDestinationFileName(tempMerged.toString());

	        // PDFBox 3.0.5
	        merger.mergeDocuments(
	                IOUtils.createMemoryOnlyStreamCache()
	        );

	        Files.move(
	                tempMerged,
	                finalPdf.toPath(),
	                StandardCopyOption.REPLACE_EXISTING
	        );

	        RfiAttachments attachment = RfiAttachments.builder()
	                .rfi(rfi)
	                .description(description)
	                .fileName(finalFileName)
	                .uploadedAt(LocalDateTime.now())
	                .uploadedBy(userId)
	                .build();

	        uploadAttachmentRepository.save(attachment);

	        return "Attachment uploaded successfully.";

	    } catch (Exception e) {

	        e.printStackTrace();

	        return "Something went wrong, please try after some time! "
	                + e.getMessage();
	    }
	}



    @Override
    public String getInspectionAccess(
            String userId,
            String permissionType) {

        String accessType =
                rfiRepository.getInspectionAccess(
                        userId,
                        permissionType
                );

        if (accessType == null) {
            return "NO_ACCESS";
        }

        return accessType;
    }


}
