package com.er.erbackend.rfi.service;


import java.util.List;

import com.er.erbackend.rfi.dto.RfiDescriptionResponseDto;

public interface RfiDescriptionService {

    List<RfiDescriptionResponseDto> getReferenceFormData();
    
    void deleteRfiDescription(Integer id);
}
