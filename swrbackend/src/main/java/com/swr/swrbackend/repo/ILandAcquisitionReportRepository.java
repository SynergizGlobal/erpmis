package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.LandAcquisition;


public interface ILandAcquisitionReportRepository {
	
	List<LandAcquisition> getProjectsFilterListInLandReport(LandAcquisition obj) throws Exception;

	List<LandAcquisition> getTypeOfLandListInLandReport(LandAcquisition obj) throws Exception;

	List<LandAcquisition> getSubCategoryOfLandFilterListInLandReport(LandAcquisition obj) throws Exception;

	List<LandAcquisition> getWorksFilterListInLandReport(LandAcquisition obj) throws Exception;

	LandAcquisition getLandAcquisitionData(LandAcquisition obj) throws Exception;

}
