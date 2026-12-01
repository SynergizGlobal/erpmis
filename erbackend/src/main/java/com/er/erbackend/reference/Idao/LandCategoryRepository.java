package com.er.erbackend.reference.Idao;
 	
import java.util.List;

import com.er.erbackend.reference.model.LandAcquisition;

public interface LandCategoryRepository {
	
   public List<LandAcquisition> getAllCategories();

    public boolean addCategory(String categoryName);

    public boolean updateCategory(String oldName, String newName);

    public boolean deleteCategory(String categoryName);

    public boolean existsByName(String categoryName);

}
