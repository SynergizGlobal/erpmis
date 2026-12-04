package com.er.erbackend.service;

import com.er.erbackend.DTO.StructureReferenceRequest;
import com.er.erbackend.entity.StructureReference;
import com.er.erbackend.entity.TestObligation;
import lombok.*;

import java.util.List;

public interface StructureReferenceService {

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
