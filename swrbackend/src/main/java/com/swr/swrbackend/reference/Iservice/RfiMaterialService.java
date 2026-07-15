package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.ItemDTO;
import com.swr.swrbackend.reference.model.MaterialGroupDTO;

public interface RfiMaterialService {

    List<ItemDTO> getAllItems();

    List<MaterialGroupDTO> getGroupedMaterials();

    void addMaterials(Long itemIdFk, String materialCsv);

    void updateMaterials(Long itemIdFkOld, Long itemIdFkNew, String materialCsv);

    void deleteMaterials(Long itemIdFk);
}
