package com.swr.swrbackend.rfi.service;


import java.util.List;

import com.swr.swrbackend.rfi.dto.RfiDescriptionResponseDto;

public interface RfiDescriptionService {

    List<RfiDescriptionResponseDto> getReferenceFormData();
    
    void deleteRfiDescription(Integer id);
}
