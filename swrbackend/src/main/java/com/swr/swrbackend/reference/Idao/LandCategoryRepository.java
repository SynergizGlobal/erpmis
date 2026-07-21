package com.swr.swrbackend.reference.Idao;
 	
import java.util.List;

import com.swr.swrbackend.reference.model.LandAcquisition;

public interface LandCategoryRepository {
	
   public List<LandAcquisition> getAllCategories();

    public boolean addCategory(String categoryName);

    public boolean updateCategory(String oldName, String newName);

    public boolean deleteCategory(String categoryName);

    public boolean existsByName(String categoryName);

}
