package com.swr.swrbackend.dms.service.impl;


import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.dms.dto.ReferenceLetterDTO;
import com.swr.swrbackend.dms.repository.CorrespondenceReferenceRepository;
import com.swr.swrbackend.dms.service.CorrespondenceReferenceService;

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
