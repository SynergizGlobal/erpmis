package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.ItemDTO;

public interface RfiItemService {

    List<ItemDTO> getAllItems();

    ItemDTO addItem(String item);

    ItemDTO updateItem(Long id, String item);

    void deleteItem(Long id);
}
