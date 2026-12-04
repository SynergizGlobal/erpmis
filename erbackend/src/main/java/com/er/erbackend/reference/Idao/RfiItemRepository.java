package com.er.erbackend.reference.Idao;

import java.util.List;

import com.er.erbackend.reference.model.ItemDTO;

public interface RfiItemRepository {

    List<ItemDTO> findAll();

    ItemDTO findById(Long id);

    boolean existsByItem(String item, Long excludeId);

    ItemDTO save(String item);

    int update(Long id, String item);

    int deleteById(Long id);

    boolean isItemInUse(Long id);
}
