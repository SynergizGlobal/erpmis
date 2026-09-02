package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.reference.IMPLdao.MaterialMasterRepository;
import com.swr.swrbackend.reference.Iservice.MaterialMasterService;
import com.swr.swrbackend.reference.model.MaterialMaster;

@Service
public class MaterialMasterServiceImpl implements MaterialMasterService {

    @Autowired
    private MaterialMasterRepository materialMasterRepository;

    @Override
    public List<MaterialMaster> getAllMaterials() {
        return materialMasterRepository.findAll();
    }

    @Override
    public MaterialMaster getMaterial(String materialCode) {
        if (materialCode == null || materialCode.trim().isEmpty()) {
            throw new IllegalArgumentException("Material code must not be empty");
        }
        return materialMasterRepository.findByCode(materialCode);
    }

    @Override
    @Transactional
    public MaterialMaster addMaterial(MaterialMaster material) {
        validate(material, false);
        if (materialMasterRepository.existsByCode(material.getMaterialCode())) {
            throw new IllegalArgumentException("Material code already exists: " + material.getMaterialCode());
        }
        materialMasterRepository.insertMaterial(material);
        materialMasterRepository.replaceDocuments(material.getMaterialCode(), material.getDocumentList());
        return materialMasterRepository.findByCode(material.getMaterialCode());
    }

    @Override
    @Transactional
    public MaterialMaster updateMaterial(MaterialMaster material) {
        validate(material, true);
        materialMasterRepository.updateMaterial(material);
        materialMasterRepository.replaceDocuments(material.getMaterialCode(), material.getDocumentList());
        return materialMasterRepository.findByCode(material.getMaterialCode());
    }

    @Override
    public boolean deleteMaterial(String materialCode) {
        if (materialCode == null || materialCode.trim().isEmpty()) {
            throw new IllegalArgumentException("Material code must not be empty");
        }
        return materialMasterRepository.deleteByCode(materialCode);
    }

    private void validate(MaterialMaster material, boolean isUpdate) {
        if (material.getMaterialCode() == null || material.getMaterialCode().trim().isEmpty()) {
            throw new IllegalArgumentException("Material code is required");
        }
        if (material.getMaterialName() == null || material.getMaterialName().trim().isEmpty()) {
            throw new IllegalArgumentException("Material name is required");
        }

        String excludeCode = isUpdate ? material.getMaterialCode() : null;
        if (materialMasterRepository.existsByName(material.getMaterialName(), excludeCode)) {
            throw new IllegalArgumentException(
                "A material with this name already exists: " + material.getMaterialName());
        }

        if (material.getUom() == null || material.getUom().trim().isEmpty()) {
            throw new IllegalArgumentException("Unit of measurement is required");
        }
    }
}