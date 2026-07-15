package com.swr.swrbackend.reference.IMPLservice;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.RfiMaterialRepository;
import com.swr.swrbackend.reference.Iservice.RfiMaterialService;
import com.swr.swrbackend.reference.model.ItemDTO;
import com.swr.swrbackend.reference.model.MaterialGroupDTO;

@Service
public class RfiMaterialServiceImpl implements RfiMaterialService {

    @Autowired
    private RfiMaterialRepository materialRepository;

    @Override
    public List<ItemDTO> getAllItems() {
        return materialRepository.findAllItems();
    }

    @Override
    public List<MaterialGroupDTO> getGroupedMaterials() {
        return materialRepository.findGroupedByItem();
    }

    @Override
    public void addMaterials(Long itemIdFk, String materialCsv) {
        if (itemIdFk == null) {
            throw new IllegalArgumentException("Item is required");
        }
        List<String> cleaned = splitAndClean(materialCsv);
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("At least one material is required");
        }
        if (!materialRepository.itemExists(itemIdFk)) {
            throw new RuntimeException("Item not found");
        }
        materialRepository.addMaterials(itemIdFk, cleaned);
    }

    @Override
    public void updateMaterials(Long itemIdFkOld, Long itemIdFkNew, String materialCsv) {
        if (itemIdFkOld == null || itemIdFkNew == null) {
            throw new IllegalArgumentException("Item is required");
        }
        List<String> cleaned = splitAndClean(materialCsv);
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("At least one material is required");
        }
        if (!materialRepository.itemExists(itemIdFkNew)) {
            throw new RuntimeException("Item not found");
        }
        materialRepository.replaceMaterials(itemIdFkOld, itemIdFkNew, cleaned);
    }

    @Override
    public void deleteMaterials(Long itemIdFk) {
        if (itemIdFk == null) {
            throw new IllegalArgumentException("Item is required");
        }
        int deleted = materialRepository.deleteByItem(itemIdFk);
        if (deleted == 0) {
            throw new RuntimeException("No materials found for this item");
        }
    }

    private List<String> splitAndClean(String csv) {
        if (csv == null || csv.trim().isEmpty()) {
            return new ArrayList<>();
        }
        List<String> result = new ArrayList<>();
        for (String part : Arrays.asList(csv.split(","))) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty() && !result.contains(trimmed)) {
                result.add(trimmed);
            }
        }
        return result;
    }
}
