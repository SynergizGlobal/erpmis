package com.swr.swrbackend.reference.Iservice;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.IMPLdao.ElectricalBuildingTypeRepository;
import com.swr.swrbackend.reference.model.ElectricalBuildingType;

import java.util.List;

@Service
public class ElectricalBuildingTypeService {

    @Autowired
    private ElectricalBuildingTypeRepository electricalBuildingTypeRepository;

    public ElectricalBuildingType addElectricalBuildingType(ElectricalBuildingType buildingType) {
        if (buildingType.getBuildingType() == null || buildingType.getBuildingType().trim().isEmpty()) {
            throw new IllegalArgumentException("Building type is required");
        }
        if (electricalBuildingTypeRepository.existsByName(buildingType.getBuildingType())) {
            throw new IllegalArgumentException("Building type already exists");
        }
        Long newId = electricalBuildingTypeRepository.save(buildingType);
        buildingType.setId(newId);
        return buildingType;
    }

    public List<ElectricalBuildingType> getAllElectricalBuildingTypes() {
        return electricalBuildingTypeRepository.findAll();
    }

    public ElectricalBuildingType getElectricalBuildingType(Long id) {
        ElectricalBuildingType buildingType = electricalBuildingTypeRepository.findById(id);
        if (buildingType == null) {
            throw new RuntimeException("Electrical building type not found");
        }
        return buildingType;
    }

    public ElectricalBuildingType updateElectricalBuildingType(ElectricalBuildingType buildingType) {
        if (buildingType.getBuildingType() == null || buildingType.getBuildingType().trim().isEmpty()) {
            throw new IllegalArgumentException("Building type is required");
        }
        ElectricalBuildingType existing = electricalBuildingTypeRepository.findById(buildingType.getId());
        if (existing == null) {
            throw new RuntimeException("Electrical building type not found");
        }
        if (electricalBuildingTypeRepository.existsByNameExcludingId(buildingType.getBuildingType(), buildingType.getId())) {
            throw new IllegalArgumentException("Building type already exists");
        }
        electricalBuildingTypeRepository.update(buildingType);
        return buildingType;
    }

    public boolean deleteElectricalBuildingType(Long id) {
        ElectricalBuildingType existing = electricalBuildingTypeRepository.findById(id);
        if (existing == null) {
            throw new RuntimeException("Electrical building type not found");
        }
        int rows = electricalBuildingTypeRepository.deleteById(id);
        return rows > 0;
    }

    /**
     * Find-or-create: used when a user types a new building type inline
     * from the Structure detail form's creatable dropdown.
     */
    public ElectricalBuildingType findOrCreateByName(String buildingTypeName) {
        if (buildingTypeName == null || buildingTypeName.trim().isEmpty()) {
            throw new IllegalArgumentException("Building type is required");
        }
        List<ElectricalBuildingType> all = electricalBuildingTypeRepository.findAll();
        for (ElectricalBuildingType b : all) {
            if (b.getBuildingType().equalsIgnoreCase(buildingTypeName.trim())) {
                return b;
            }
        }
        ElectricalBuildingType created = new ElectricalBuildingType();
        created.setBuildingType(buildingTypeName.trim());
        Long newId = electricalBuildingTypeRepository.save(created);
        created.setId(newId);
        return created;
    }
}