package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.TraceabilityDTO;

public interface TraceabilityService {
    TraceabilityDTO getChainForObligation(Long obligationId);
}