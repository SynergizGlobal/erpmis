package com.er.erbackend.service;

import com.er.erbackend.DTO.TraceabilityDTO;

public interface TraceabilityService {
    TraceabilityDTO getChainForObligation(Long obligationId);
}