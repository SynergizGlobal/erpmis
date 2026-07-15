package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.reference.Iservice.RfiMaterialService;
import com.swr.swrbackend.reference.model.ItemDTO;
import com.swr.swrbackend.reference.model.MaterialGroupDTO;

@RestController
@RequestMapping("/api/rfi-material")
public class RfiMaterialController {

    @Autowired
    private RfiMaterialService materialService;

    // GET /api/material
    @GetMapping
    public Map<String, Object> getAll() {
        Map<String, Object> response = new HashMap<>();
        try {
            List<ItemDTO> itemsList = materialService.getAllItems();
            List<MaterialGroupDTO> grouped = materialService.getGroupedMaterials();

            Map<String, Object> materialDetails = new HashMap<>();
            materialDetails.put("dList1", grouped);

            response.put("status", true);
            response.put("itemsList", itemsList);
            response.put("materialDetails", materialDetails);
        } catch (Exception e) {
            response.put("status", false);
            response.put("message", e.getMessage() != null ? e.getMessage() : "Failed to load materials");
        }
        return response;
    }

    // POST /api/rfi-material/add   body: { "item_id_fk": 1, "material": "bricks,cement" }
    @PostMapping("/add")
    public Map<String, Object> add(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        try {
            Long itemIdFk = toLong(body.get("item_id_fk"));
            String material = (String) body.get("material");

            materialService.addMaterials(itemIdFk, material);

            response.put("status", true);
            response.put("message", "Material added successfully");
        } catch (Exception e) {
            response.put("status", false);
            response.put("message", e.getMessage() != null ? e.getMessage() : "Add failed");
        }
        return response;
    }

    // POST /api/rfi-material/update
    // body: { "item_id_fk_old": 1, "item_id_fk_new": 2, "material_new": "bricks,cement" }
    @PostMapping("/update")
    public Map<String, Object> update(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        try {
            Long itemIdFkOld = toLong(body.get("item_id_fk_old"));
            Long itemIdFkNew = toLong(body.get("item_id_fk_new"));
            String materialNew = (String) body.get("material_new");

            materialService.updateMaterials(itemIdFkOld, itemIdFkNew, materialNew);

            response.put("status", true);
            response.put("message", "Material updated successfully");
        } catch (Exception e) {
            response.put("status", false);
            response.put("message", e.getMessage() != null ? e.getMessage() : "Update failed");
        }
        return response;
    }

    // POST /api/rfi-material/delete   body: { "item_id_fk": 1 }
    @PostMapping("/delete")
    public Map<String, Object> delete(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        try {
            Long itemIdFk = toLong(body.get("item_id_fk"));
            materialService.deleteMaterials(itemIdFk);

            response.put("status", true);
            response.put("message", "Material deleted successfully");
        } catch (Exception e) {
            response.put("status", false);
            response.put("message", e.getMessage() != null ? e.getMessage() : "Delete failed");
        }
        return response;
    }

    // JSON numbers deserialize as Integer for small values; normalize to Long
    private Long toLong(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number) {
            return ((Number) value).longValue();
        }
        return Long.parseLong(value.toString());
    }
}
