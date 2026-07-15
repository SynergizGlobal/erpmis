package com.swr.swrbackend.reference.IMPLservice;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.RfiItemRepository;
import com.swr.swrbackend.reference.Iservice.RfiItemService;
import com.swr.swrbackend.reference.model.ItemDTO;

@Service
public class RfiItemServiceImpl implements RfiItemService {

    @Autowired
    private RfiItemRepository itemRepository;

    @Override
    public List<ItemDTO> getAllItems() {
        return itemRepository.findAll();
    }

    @Override
    public ItemDTO addItem(String item) {
        String trimmed = item == null ? "" : item.trim();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException("Item is required");
        }
        if (itemRepository.existsByItem(trimmed, null)) {
            throw new RuntimeException("Item already exists");
        }
        return itemRepository.save(trimmed);
    }

    @Override
    public ItemDTO updateItem(Long id, String item) {
        String trimmed = item == null ? "" : item.trim();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException("Item is required");
        }

        ItemDTO existing = itemRepository.findById(id);
        if (existing == null) {
            throw new RuntimeException("Item not found");
        }
        if (itemRepository.existsByItem(trimmed, id)) {
            throw new RuntimeException("Item already exists");
        }

        itemRepository.update(id, trimmed);
        return new ItemDTO(id, trimmed);
    }

    @Override
    public void deleteItem(Long id) {
        ItemDTO existing = itemRepository.findById(id);
        if (existing == null) {
            throw new RuntimeException("Item not found");
        }
        if (itemRepository.isItemInUse(id)) {
            throw new RuntimeException("This item is in use and cannot be deleted");
        }
        itemRepository.deleteById(id);
    }
}