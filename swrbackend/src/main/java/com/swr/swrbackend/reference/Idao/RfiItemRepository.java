package com.swr.swrbackend.reference.Idao;

import java.util.List;

import com.swr.swrbackend.reference.model.ItemDTO;

public interface RfiItemRepository {

    List<ItemDTO> findAll();

    ItemDTO findById(Long id);

    boolean existsByItem(String item, Long excludeId);

    ItemDTO save(String item);

    int update(Long id, String item);

    int deleteById(Long id);

    /**
     * Checks whether this item is referenced elsewhere (e.g. in RFI records)
     * before allowing deletion. Adjust the table/column name below to match
     * wherever items are actually referenced in your schema.
     */
    boolean isItemInUse(Long id);
}
