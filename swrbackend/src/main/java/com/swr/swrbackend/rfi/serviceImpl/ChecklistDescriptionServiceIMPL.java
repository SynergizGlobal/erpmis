package com.swr.swrbackend.rfi.serviceImpl;


import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus;
import com.swr.swrbackend.rfi.dto.BulkChecklistDescriptionDto;
import com.swr.swrbackend.rfi.dto.BulkChecklistDescriptionResponse;
import com.swr.swrbackend.rfi.dto.CheckListDescriptionDto;
import com.swr.swrbackend.rfi.dto.CheckListResponse;
import com.swr.swrbackend.rfi.dto.ChecklistDTO;
import com.swr.swrbackend.rfi.dto.ChecklistItemsDTO;
import com.swr.swrbackend.rfi.dto.ChecklistProjection;
import com.swr.swrbackend.rfi.dto.ChecklistResponseDTO;
import com.swr.swrbackend.rfi.dto.EnclosureChecklistDescriptionProjection;
import com.swr.swrbackend.rfi.entity.ChecklistDescription;
import com.swr.swrbackend.rfi.entity.RFIChecklistItem;
import com.swr.swrbackend.rfi.entity.RfiEnclosureMaster;
import com.swr.swrbackend.rfi.repository.ChecklistDescriptionRepository;
import com.swr.swrbackend.rfi.repository.EncloserMasterRepository;
import com.swr.swrbackend.rfi.repository.RFIInspectionChecklistRepository;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChecklistDescriptionServiceIMPL {
    private final ChecklistDescriptionRepository descriptionRepository;
    private final EncloserMasterRepository masterRepository;
    private final RFIInspectionChecklistRepository checklistItemRepository;


    @Transactional
    public List<ChecklistDescription> save(Long id, CheckListDescriptionDto dto) {
        RfiEnclosureMaster enclosureMaster = masterRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Checklist id not found"));

        ChecklistDescription description = new ChecklistDescription();
        description.setChecklistDescription(dto.checkListDescription());
        description.setEnclosureMasters(enclosureMaster);
        descriptionRepository.save(description);

        return descriptionRepository.findAllChecklistDescriptionByEnclosureMastersId(id);
    }
    
    
    @Transactional
    public BulkChecklistDescriptionResponse saveBulkChecklistDescriptions(
            Long masterId,
            BulkChecklistDescriptionDto dto) {

        RfiEnclosureMaster enclosureMaster =
                masterRepository.findById(masterId)
                        .orElseThrow(() ->
                                new EntityNotFoundException(
                                        "Checklist id not found"
                                )
                        );

        if (dto == null
                || dto.checklistDescriptions() == null
                || dto.checklistDescriptions().isEmpty()) {

            throw new IllegalArgumentException(
                    "At least one checklist description is required."
            );
        }

        /*
         * Clean input values.
         */
        List<String> checklistDescriptions =
                dto.checklistDescriptions()
                        .stream()
                        .filter(Objects::nonNull)
                        .map(String::trim)
                        .filter(value -> !value.isEmpty())
                        .toList();

        if (checklistDescriptions.isEmpty()) {

            throw new IllegalArgumentException(
                    "At least one valid checklist description is required."
            );
        }

        /*
         * Remove duplicates entered in the same request.
         *
         * Keeps the first entered value.
         */
        Map<String, String> uniqueMap =
                checklistDescriptions.stream()
                        .collect(Collectors.toMap(
                                value -> value.toLowerCase(),
                                value -> value,
                                (existing, duplicate) -> existing,
                                LinkedHashMap::new
                        ));

        List<String> uniqueChecklistDescriptions =
                new ArrayList<>(
                        uniqueMap.values()
                );

        /*
         * Normalize values for DB comparison.
         */
        List<String> normalizedDescriptions =
                uniqueChecklistDescriptions
                        .stream()
                        .map(String::toLowerCase)
                        .toList();

        /*
         * Find descriptions which already exist
         * for this enclosure master.
         */
        List<ChecklistDescription> existingDescriptions =
                descriptionRepository
                        .findExistingChecklistDescriptions(
                                masterId,
                                normalizedDescriptions
                        );

        Set<String> existingDescriptionSet =
                existingDescriptions
                        .stream()
                        .map(
                                ChecklistDescription
                                        ::getChecklistDescription
                        )
                        .filter(Objects::nonNull)
                        .map(String::trim)
                        .map(String::toLowerCase)
                        .collect(Collectors.toSet());

        /*
         * Identify duplicates.
         */
        List<String> duplicateChecklistDescriptions =
                uniqueChecklistDescriptions
                        .stream()
                        .filter(value ->
                                existingDescriptionSet.contains(
                                        value.toLowerCase()
                                )
                        )
                        .toList();

        /*
         * Save only new checklist descriptions.
         */
        List<ChecklistDescription> newChecklistDescriptions =
                uniqueChecklistDescriptions
                        .stream()
                        .filter(value ->
                                !existingDescriptionSet.contains(
                                        value.toLowerCase()
                                )
                        )
                        .map(value -> {

                            ChecklistDescription checklistDescription =
                                    new ChecklistDescription();

                            checklistDescription
                                    .setChecklistDescription(
                                            value
                                    );

                            checklistDescription
                                    .setEnclosureMasters(
                                            enclosureMaster
                                    );

                            return checklistDescription;

                        })
                        .toList();

        List<ChecklistDescription> savedChecklistDescriptions =
                new ArrayList<>();

        if (!newChecklistDescriptions.isEmpty()) {

            savedChecklistDescriptions =
                    descriptionRepository.saveAll(
                            newChecklistDescriptions
                    );
        }

        return new BulkChecklistDescriptionResponse(
                savedChecklistDescriptions,
                duplicateChecklistDescriptions
        );
    }
    
    

    @Transactional
    public List<ChecklistDescription> update(Long id, CheckListDescriptionDto dto) {
        ChecklistDescription description = descriptionRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Checklist id not found"));
        description.setChecklistDescription(dto.checkListDescription());
        ChecklistDescription saved = descriptionRepository.save(description);
        Long masterId = saved.getEnclosureMasters().getId();
        return descriptionRepository.findAllChecklistDescriptionByEnclosureMastersId(masterId);
    }

    @Transactional
    public List<ChecklistDescription> deleteById(Long id) {
        ChecklistDescription description = descriptionRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Checklist id not found"));
        Long masterId = description.getEnclosureMasters().getId();
        descriptionRepository.delete(description);
        return descriptionRepository.findAllChecklistDescriptionByEnclosureMastersId(masterId);
    }

    @Transactional(readOnly = true)
    public List<EnclosureChecklistDescriptionProjection> findAllByEn(Long id) {

        return checklistItemRepository
                .findAllChecklistDescriptionByEnclosureMastersId(id);
    }


    public List<ChecklistDTO> getChecklists(String enclosername) {
        List<ChecklistProjection> projections = descriptionRepository
                .findAllWithConditionalChecklistDescription(enclosername);

        return projections.stream()
                .map(proj -> new ChecklistDTO(
                        proj.getId(),
                        proj.getEnclosername(),
                        proj.getAction(),
                        proj.getChecklistDescription()
                ))
                .collect(Collectors.toList());
    }

    public List<CheckListResponse>getChecklistDesciptionDetails(String encloserName) {
        List<ChecklistProjection> allWithConditionalChecklistDescription =
                descriptionRepository.findAllChecklistDescriptionByName(encloserName);


        List<Long> listOfCheckListIds = allWithConditionalChecklistDescription.stream().map(ChecklistProjection::getChecklistId).toList();


        List<ChecklistDescription> allById = descriptionRepository.findAllById(listOfCheckListIds);

        List<CheckListResponse> list = allById.stream().map(check -> {
            CheckListResponse response = new CheckListResponse();
            response.setChecklistDescId(check.getId());
            response.setChecklistDescription(check.getChecklistDescription());
            return response;
        }).toList();
        List<Long> checkListDescriptionIds = allById.stream().map(ChecklistDescription::getId).toList();

        List<RFIChecklistItem> byChecklistDescription = checklistItemRepository.findByChecklistDescription(checkListDescriptionIds);

        for (CheckListResponse res : list) {
            RFIChecklistItem matchedItem =
                    byChecklistDescription.stream().filter(item -> item.getChecklistDescription().getId().equals(res.getChecklistDescId()))
                            .findFirst().orElse(null);
            if(matchedItem != null) {
//            	res.setEnclosureName(matchedItem.getEnclosureName());
                res.setEngineerStatus(matchedItem.getEngineerStatus());
                res.setContractorStatus(matchedItem.getContractorStatus());
                res.setContractorRemarks(matchedItem.getContractorRemark());
                res.setEngineerRemark(matchedItem.getAeRemark());
            }
        }

        return list;

    }
    
//    public ChecklistResponseDTO getChecklistDesciptionDetails(
//            String encloserName,
//            String rfiDescription,
//            Long rfiId,
//            String dept) {
//
//        List<ChecklistProjection> allWithConditionalChecklistDescription =
//                descriptionRepository.findAllChecklistDescriptionByName(encloserName);
//
//        List<Long> listOfCheckListIds = allWithConditionalChecklistDescription.stream()
//                .map(ChecklistProjection::getChecklistId)
//                .toList();
//
//        List<ChecklistDescription> allById =
//                descriptionRepository.findAllById(listOfCheckListIds);
//
//        List<Long> checkListDescriptionIds =
//                allById.stream()
//                        .map(ChecklistDescription::getId)
//                        .toList();
//
//        List<RFIChecklistItem> byChecklistDescription =
//                checklistItemRepository.findByChecklistDescriptionAndRfi(
//                        checkListDescriptionIds,
//                        rfiId,
//                        rfiDescription,
//                        encloserName);
//
//        Optional<Integer> enggWorkStatusValue = Optional.empty();
//        InspectionWorkFlowStatus enggWorkStatus = null;
//
//        if (!dept.equalsIgnoreCase("Engg")) {
//            enggWorkStatusValue =
//                    checklistItemRepository.getWorkStatusbyRfiIdAndUploadedby(
//                            rfiId,
//                            "Engg");
//
//            if (enggWorkStatusValue.isPresent()) {
//                enggWorkStatus =
//                        (enggWorkStatusValue.get() == 1)
//                                ? InspectionWorkFlowStatus.SUBMITTED
//                                : InspectionWorkFlowStatus.draft;
//            }
//        }
//
//        ChecklistResponseDTO response = new ChecklistResponseDTO();
//
//        response.setEnclosureName(encloserName);
//        response.setRfiDescription(rfiDescription);
//
//        List<ChecklistItemsDTO> items = new ArrayList<>();
//
//        for (ChecklistDescription check : allById) {
//
//            ChecklistItemsDTO itemDto = new ChecklistItemsDTO();
//
//            itemDto.setChecklistDescId(check.getId());
//            itemDto.setChecklistDescription(check.getChecklistDescription());
//
//            RFIChecklistItem matchedItem =
//                    byChecklistDescription.stream()
//                            .filter(item ->
//                                    item.getChecklistDescription()
//                                            .getId()
//                                            .equals(check.getId()))
//                            .findFirst()
//                            .orElse(null);
//
//            if (matchedItem != null) {
//
//                response.setGradeOfConcrete(
//                        matchedItem.getGradeOfConcrete());
//
//                itemDto.setContractorStatus(
//                        matchedItem.getContractorStatus());
//
//                itemDto.setContractorRemarks(
//                        matchedItem.getContractorRemark());
//
//                if (dept.equalsIgnoreCase("Engg")) {
//
//                    itemDto.setEngineerStatus(
//                            matchedItem.getEngineerStatus());
//
//                    itemDto.setEngineerRemark(
//                            matchedItem.getAeRemark());
//
//                } else if (enggWorkStatus ==
//                        InspectionWorkFlowStatus.SUBMITTED) {
//
//                    itemDto.setEngineerStatus(
//                            matchedItem.getEngineerStatus());
//
//                    itemDto.setEngineerRemark(
//                            matchedItem.getAeRemark());
//                }
//            }
//
//            items.add(itemDto);
//        }
//
//        response.setChecklistItems(items);
//
//        return response;
//    }
    
    
    public ChecklistResponseDTO getChecklistDesciptionDetails(
            String encloserName,
            String rfiDescription,
            Long rfiId) {

        // ============================================================
        // 1. Get checklist descriptions for this enclosure
        // ============================================================

        List<ChecklistProjection> allWithConditionalChecklistDescription =
                descriptionRepository.findAllChecklistDescriptionByName(
                        encloserName);

        List<Long> listOfCheckListIds =
                allWithConditionalChecklistDescription.stream()
                        .map(ChecklistProjection::getChecklistId)
                        .toList();

        List<ChecklistDescription> allById =
                descriptionRepository.findAllById(listOfCheckListIds);

        List<Long> checkListDescriptionIds =
                allById.stream()
                        .map(ChecklistDescription::getId)
                        .toList();


        // ============================================================
        // 2. Get saved checklist data
        //    NO DEPARTMENT RESTRICTION
        // ============================================================

        List<RFIChecklistItem> byChecklistDescription =
                checklistItemRepository.findByChecklistDescriptionAndRfi(
                        checkListDescriptionIds,
                        rfiId,
                        rfiDescription,
                        encloserName);


        // ============================================================
        // 3. Create response
        // ============================================================

        ChecklistResponseDTO response = new ChecklistResponseDTO();

        response.setEnclosureName(encloserName);
        response.setRfiDescription(rfiDescription);

        List<ChecklistItemsDTO> items = new ArrayList<>();


        // ============================================================
        // 4. Populate checklist items
        // ============================================================

        for (ChecklistDescription check : allById) {

            ChecklistItemsDTO itemDto = new ChecklistItemsDTO();

            itemDto.setChecklistDescId(check.getId());

            itemDto.setChecklistDescription(
                    check.getChecklistDescription());


            // Find saved checklist record
            RFIChecklistItem matchedItem =
                    byChecklistDescription.stream()
                            .filter(item ->
                                    item.getChecklistDescription() != null
                                    && item.getChecklistDescription()
                                            .getId()
                                            .equals(check.getId()))
                            .findFirst()
                            .orElse(null);


            if (matchedItem != null) {

                // ====================================================
                // Grade
                // ====================================================

                response.setGradeOfConcrete(
                        matchedItem.getGradeOfConcrete());


                // ====================================================
                // Contractor data
                // ====================================================

                itemDto.setContractorStatus(
                        matchedItem.getContractorStatus());

                itemDto.setContractorRemarks(
                        matchedItem.getContractorRemark());


                // ====================================================
                // Engineer data
                // ====================================================

                itemDto.setEngineerStatus(
                        matchedItem.getEngineerStatus());

                itemDto.setEngineerRemark(
                        matchedItem.getAeRemark());
            }


            items.add(itemDto);
        }


        // ============================================================
        // 5. Set checklist items
        // ============================================================

        response.setChecklistItems(items);

        return response;
    }
}

