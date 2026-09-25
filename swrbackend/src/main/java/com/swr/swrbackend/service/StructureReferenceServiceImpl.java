package com.swr.swrbackend.service;

import com.swr.swrbackend.DTO.StructureReferenceRequest;
import com.swr.swrbackend.entity.StructureReference;
import com.swr.swrbackend.entity.TestObligation;
import com.swr.swrbackend.repo.StructureReferenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StructureReferenceServiceImpl implements StructureReferenceService {

    private final StructureReferenceRepository structureReferencerepo;
    private final TestGenerationEngineService testGenerationEngineService;

    @Override
    @Transactional
    public CreateResult create(StructureReferenceRequest request) {
        StructureReference reference = StructureReference.builder()
                .projectId(request.getProjectId())
                .sectionId(request.getSectionId())
                .contractId(request.getContractId())
                .component(request.getComponent())
                .quantity(request.getQuantity())
                .materialCode(request.getMaterialCode())
                .materialName(request.getMaterialName())
                .build();
        StructureReference saved = structureReferencerepo.save(reference);

        // Creating this master row IS the "structure event" trigger — see
        // Nihal's instruction to link this reference form directly to test
        // generation. Matched against QualityTestMaster.materialGroup using
        // this row's materialCode as the key (see the note on this design
        // in the code review — seed PER_STRUCTURE test configs with
        // materialGroup set to a real materialCode, not an arbitrary label).
        List<TestObligation> generated = testGenerationEngineService.generateForStructureEvent(
                saved.getProjectId(), saved.getSectionId(), saved.getContractId(),
                saved.getMaterialCode(), saved.getComponent(), saved.getId());

        return CreateResult.builder()
                .reference(saved)
                .generatedObligations(generated)
                .build();
    }

    @Override
    public List<StructureReference> listByContract(String contractId) {
        return structureReferencerepo.findByContractIdOrderByCreatedAtDesc(contractId);
    }
}
