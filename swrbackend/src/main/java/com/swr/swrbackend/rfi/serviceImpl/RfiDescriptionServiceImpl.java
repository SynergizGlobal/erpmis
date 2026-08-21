package com.swr.swrbackend.rfi.serviceImpl;


import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.swr.swrbackend.rfi.dto.RfiDescriptionResponseDto;
import com.swr.swrbackend.rfi.repository.RfiDescriptionRepository;
import com.swr.swrbackend.rfi.service.RfiDescriptionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RfiDescriptionServiceImpl implements RfiDescriptionService {

    private final RfiDescriptionRepository repository;

    @Override
    public List<RfiDescriptionResponseDto> getReferenceFormData() {

        List<Object[]> results =
                repository.findReferenceFormData();

        List<RfiDescriptionResponseDto> response =
                new ArrayList<>();

        for (Object[] row : results) {

            Integer id =
                    row[0] != null
                            ? ((Number) row[0]).intValue()
                            : null;

            String activity =
                    row[1] != null
                            ? row[1].toString()
                            : null;

            String rfiDescription =
                    row[2] != null
                            ? row[2].toString()
                            : null;

            String enclosureIds =
                    row[3] != null
                            ? row[3].toString()
                            : null;

            String enclosures =
                    row[4] != null
                            ? row[4].toString()
                            : null;

            String rfiCategory =
                    row[5] != null
                            ? row[5].toString()
                            : null;

            Boolean canDelete =
                    row[6] != null
                            ? (Boolean) row[6]
                            : true;

            response.add(
                    new RfiDescriptionResponseDto(
                            id,
                            activity,
                            rfiDescription,
                            enclosureIds,
                            enclosures,
                            rfiCategory,
                            canDelete
                    )
            );
        }

        return response;
    }
    
    @Override
    public void deleteRfiDescription(Integer id) {

        if (!repository.existsById(id)) {
            throw new RuntimeException("RFI Description not found with id: " + id);
        }

        repository.deleteById(id);
    }
    
    
    
}