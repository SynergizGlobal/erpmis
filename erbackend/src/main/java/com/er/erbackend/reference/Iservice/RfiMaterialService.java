package com.er.erbackend.reference.Iservice;

import java.util.List;

import com.er.erbackend.reference.model.ItemDTO;
import com.er.erbackend.reference.model.MaterialGroupDTO;

public interface RfiMaterialService {

    List<ItemDTO> getAllItems();

    List<MaterialGroupDTO> getGroupedMaterials();

    void addMaterials(Long itemIdFk, String materialCsv);

    void updateMaterials(Long itemIdFkOld, Long itemIdFkNew, String materialCsv);

    void deleteMaterials(Long itemIdFk);
}
