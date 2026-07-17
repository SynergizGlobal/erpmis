package com.swr.swrbackend.rfi.serviceImpl;


import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus;
import com.swr.swrbackend.rfi.dto.CheckListDescriptionDto;
import com.swr.swrbackend.rfi.dto.CheckListResponse;
import com.swr.swrbackend.rfi.dto.ChecklistDTO;
import com.swr.swrbackend.rfi.dto.ChecklistItemsDTO;
import com.swr.swrbackend.rfi.dto.ChecklistProjection;
import com.swr.swrbackend.rfi.entity.ChecklistDescription;
import com.swr.swrbackend.rfi.dto.ChecklistResponseDTO;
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
    public List<ChecklistDescription> findAllByEn(Long id) {
        return descriptionRepository.findAllChecklistDescriptionByEnclosureMastersId(id);
    }


    public List<ChecklistDTO> getChecklists(String enclosername) {
        List<ChecklistProjection> projections = descriptionRepository
                .findAllWithConditionalChecklistDescription(enclosername);

        return projections.stream()
                .map(proj -> new ChecklistDTO(
                        proj.getId(),
                        proj.getEnclosername(),
                        proj.getAction(),
                        proj.getChecklisttitle(),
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
            	res.setEnclosureName(matchedItem.getEnclosureName());
                res.setEngineerStatus(matchedItem.getEngineerStatus());
                res.setContractorStatus(matchedItem.getContractorStatus());
                res.setContractorRemarks(matchedItem.getContractorRemark());
                res.setEngineerRemark(matchedItem.getAeRemark());
            }
        }

        return list;

    }
    
    public ChecklistResponseDTO getChecklistDesciptionDetails(
            String encloserName,
            String rfiDescription,
            Long rfiId,
            String dept) {

        List<ChecklistProjection> allWithConditionalChecklistDescription =
                descriptionRepository.findAllChecklistDescriptionByName(encloserName);

        List<Long> listOfCheckListIds = allWithConditionalChecklistDescription.stream()
                .map(ChecklistProjection::getChecklistId)
                .toList();

        List<ChecklistDescription> allById =
                descriptionRepository.findAllById(listOfCheckListIds);

        List<Long> checkListDescriptionIds =
                allById.stream()
                        .map(ChecklistDescription::getId)
                        .toList();

        List<RFIChecklistItem> byChecklistDescription =
                checklistItemRepository.findByChecklistDescriptionAndRfi(
                        checkListDescriptionIds,
                        rfiId,
                        rfiDescription,
                        encloserName);

        Optional<Integer> enggWorkStatusValue = Optional.empty();
        InspectionWorkFlowStatus enggWorkStatus = null;

        if (!dept.equalsIgnoreCase("Engg")) {
            enggWorkStatusValue =
                    checklistItemRepository.getWorkStatusbyRfiIdAndUploadedby(
                            rfiId,
                            "Engg");

            if (enggWorkStatusValue.isPresent()) {
                enggWorkStatus =
                        (enggWorkStatusValue.get() == 1)
                                ? InspectionWorkFlowStatus.SUBMITTED
                                : InspectionWorkFlowStatus.draft;
            }
        }

        ChecklistResponseDTO response = new ChecklistResponseDTO();

        response.setEnclosureName(encloserName);
        response.setRfiDescription(rfiDescription);

        List<ChecklistItemsDTO> items = new ArrayList<>();

        for (ChecklistDescription check : allById) {

            ChecklistItemsDTO itemDto = new ChecklistItemsDTO();

            itemDto.setChecklistDescId(check.getId());
            itemDto.setChecklistDescription(check.getChecklistDescription());

            RFIChecklistItem matchedItem =
                    byChecklistDescription.stream()
                            .filter(item ->
                                    item.getChecklistDescription()
                                            .getId()
                                            .equals(check.getId()))
                            .findFirst()
                            .orElse(null);

            if (matchedItem != null) {

                response.setGradeOfConcrete(
                        matchedItem.getGradeOfConcrete());

                itemDto.setContractorStatus(
                        matchedItem.getContractorStatus());

                itemDto.setContractorRemarks(
                        matchedItem.getContractorRemark());

                if (dept.equalsIgnoreCase("Engg")) {

                    itemDto.setEngineerStatus(
                            matchedItem.getEngineerStatus());

                    itemDto.setEngineerRemark(
                            matchedItem.getAeRemark());

                } else if (enggWorkStatus ==
                        InspectionWorkFlowStatus.SUBMITTED) {

                    itemDto.setEngineerStatus(
                            matchedItem.getEngineerStatus());

                    itemDto.setEngineerRemark(
                            matchedItem.getAeRemark());
                }
            }

            items.add(itemDto);
        }

        response.setChecklistItems(items);

        return response;
    }
}

