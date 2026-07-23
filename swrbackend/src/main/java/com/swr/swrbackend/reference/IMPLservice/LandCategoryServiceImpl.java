package com.swr.swrbackend.reference.IMPLservice;


import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.reference.Idao.LandCategoryRepository;
import com.swr.swrbackend.reference.Iservice.LandCategoryService;
import com.swr.swrbackend.reference.model.LandAcquisition;

@Service
public class LandCategoryServiceImpl implements LandCategoryService {

	@Autowired
	private LandCategoryRepository landCategoryRepository;

	@Override
	public List<LandAcquisition> getAllCategories() {
		return landCategoryRepository.getAllCategories();
	}

	@Override
	public boolean addCategory(String categoryName) {

		if (categoryName == null || categoryName.trim().isEmpty()) {
			return false;
		}

		if (landCategoryRepository.existsByName(categoryName.trim())) {
			return false;
		}

		return landCategoryRepository.addCategory(categoryName.trim());
	}

	@Override
	public boolean updateCategory(String oldName, String newName) {

		if (newName == null || newName.trim().isEmpty()) {
			return false;
		}

		if (!landCategoryRepository.existsByName(oldName)) {
			return false;
		}

		return landCategoryRepository.updateCategory(oldName, newName.trim());
	}

	@Override
	public boolean deleteCategory(String categoryName) {

		if (!landCategoryRepository.existsByName(categoryName)) {
			return false;
		}

		return landCategoryRepository.deleteCategory(categoryName);
	}

	@Override
	public boolean existsByName(String categoryName) {
		return landCategoryRepository.existsByName(categoryName);
	}
}
