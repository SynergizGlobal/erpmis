package com.er.erbackend.dms.service.impl;


import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import com.er.erbackend.dms.dto.ReferenceLetterDTO;
import com.er.erbackend.dms.repository.CorrespondenceReferenceRepository;
import com.er.erbackend.dms.service.CorrespondenceReferenceService;

import java.util.List;
@Service
@RequiredArgsConstructor
public class CorrespondenceReferenceServiceIMPL implements CorrespondenceReferenceService {

    private final CorrespondenceReferenceRepository correspondenceReferenceRepository;


    @Override
    public List<ReferenceLetterDTO> getReferenceLettersByCorrespondenceId(Long correspondenceId) {
        return correspondenceReferenceRepository.findReferenceLettersByCorrespondenceId(correspondenceId)
                .stream()
                .map(ref -> new ReferenceLetterDTO(ref.getRefId(), ref.getRefLetters()))
                .toList();
    }
}
