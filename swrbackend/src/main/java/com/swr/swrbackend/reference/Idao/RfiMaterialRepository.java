package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.ItemDTO;
import com.swr.swrbackend.reference.model.MaterialGroupDTO;

public interface RfiMaterialRepository {

    // Items for the dropdown
    List<ItemDTO> findAllItems();

    // Materials grouped by item, comma-joined (STRING_AGG), one row per item
    List<MaterialGroupDTO> findGroupedByItem();

    // Inserts each material under the given item; duplicates (same item +
    // material) are silently skipped via ON CONFLICT DO NOTHING
    void addMaterials(Long itemIdFk, List<String> materials);

    // Delete-then-reinsert: removes all rows for oldItemIdFk, then inserts
    // the new material list under newItemIdFk
    void replaceMaterials(Long oldItemIdFk, Long newItemIdFk, List<String> materials);

    // Deletes all material rows for the given item
    int deleteByItem(Long itemIdFk);

    boolean itemExists(Long itemIdFk);
}
