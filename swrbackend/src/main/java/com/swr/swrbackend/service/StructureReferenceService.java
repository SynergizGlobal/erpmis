package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.StructureReferenceRequest;
import com.swr.swrbackend.entity.StructureReference;
import com.swr.swrbackend.entity.TestObligation;
import lombok.*;

import java.util.List;

public interface StructureReferenceService {

    /** Creates the master row AND triggers PER_STRUCTURE test generation for it in one step. */
    CreateResult create(StructureReferenceRequest request);

    List<StructureReference> listByContract(String contractId);

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    class CreateResult {
        private StructureReference reference;
        private List<TestObligation> generatedObligations;
    }
}
