package com.swr.swrbackend.reference.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.swr.swrbackend.reference.Iservice.LandCategoryService;
import com.swr.swrbackend.reference.model.LandAcquisition;

@RestController
@CrossOrigin
public class LandCategoryController {

	@Autowired
	private LandCategoryService landCategoryService;

	@PostMapping("/category")
	public Map<String, Object> getAllCategories() {

		Map<String, Object> response = new HashMap<>();

		try {
			List<LandAcquisition> categoryList = landCategoryService.getAllCategories();

			response.put("status", true);
			response.put("categoryList", categoryList);

		} catch (Exception e) {
			e.printStackTrace();
			response.put("status", false);
			response.put("error", "Failed to fetch categories");
		}

		return response;
	}

	@PostMapping("/add-category")
	public Map<String, Object> addCategory(@RequestBody LandAcquisition obj) {

		Map<String, Object> response = new HashMap<>();

		try {
			boolean added = landCategoryService.addCategory(obj.getLand_Type());

			if (added) {
				response.put("status", true);
				response.put("message", "Category added successfully");
			} else {
				response.put("status", false);
				response.put("error", "Category already exists or is invalid");
			}

		} catch (Exception e) {
			e.printStackTrace();
			response.put("status", false);
			response.put("error", "Server error while adding category");
		}

		return response;
	}

	@PostMapping("/update-category")
	public Map<String, Object> updateCategory(@RequestBody Map<String, String> payload) {

		Map<String, Object> response = new HashMap<>();

		try {
			String oldName = payload.get("category_old");
			String newName = payload.get("category_new");

			boolean updated = landCategoryService.updateCategory(oldName, newName);

			if (updated) {
				response.put("status", true);
				response.put("message", "Category updated successfully");
			} else {
				response.put("status", false);
				response.put("error", "Update failed");
			}

		} catch (Exception e) {
			e.printStackTrace();
			response.put("status", false);
			response.put("error", "Server error while updating category");
		}

		return response;
	}

	@PostMapping("/delete-category")
	public Map<String, Object> deleteCategory(@RequestBody LandAcquisition obj) {

		Map<String, Object> response = new HashMap<>();

		try {
			boolean deleted = landCategoryService.deleteCategory(obj.getLand_Type());

			if (deleted) {
				response.put("status", true);
				response.put("message", "Category deleted successfully");
			} else {
				response.put("status", false);
				response.put("error", "Delete failed");
			}

		} catch (Exception e) {
			e.printStackTrace();
			response.put("status", false);
			response.put("error", "Server error while deleting category");
		}

		return response;
	}
}
