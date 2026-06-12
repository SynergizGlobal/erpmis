package com.swr.swrbackend.reference.Iservice;

import java.util.List;

import com.swr.swrbackend.reference.model.TrainingType;

public interface LACategoryService {

	public List<TrainingType> getLACategoryList() throws Exception;

	public boolean addLACategory(TrainingType obj) throws Exception;

	public TrainingType getLandAcquisitionCategoryDetails(TrainingType obj) throws Exception;

	public boolean updateLandAcquisitionCategory(TrainingType obj) throws Exception;

	public boolean deleteLandAcquisitionCategory(TrainingType obj) throws Exception;

}
