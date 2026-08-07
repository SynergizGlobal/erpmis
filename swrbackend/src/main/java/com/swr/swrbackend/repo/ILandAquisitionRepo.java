package com.swr.swrbackend.repo;

import java.util.List;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.DTO.LandAcquisition.TreeRow;
import com.swr.swrbackend.reference.model.LandAcquisitionProcess;

public interface ILandAquisitionRepo {

	public List<LandAcquisition> getLandSectionDetails(LandAcquisition obj) throws Exception;
	
	public List<LandAcquisition> getAllLandSectionDetailsForTemplate() throws Exception;

	public List<LandAcquisition> getLandAcquisitionList(LandAcquisition obj, int startIndex, int offset, String searchParameter) throws Exception;

	public List<LandAcquisition> getLandAcquisitionWorksList(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getLandAcquisitionVillagesList(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getLandAcquisitionTypesOfLandsList(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getLandAcquisitionSubCategoryList(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getStatusList() throws Exception;

	public LandAcquisition getLandAcquisitionForm(LandAcquisition obj) throws Exception;

	public boolean addLandAcquisition(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getWorkListForLAForm(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getProjectsList(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getLandsListForLAForm(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getSubCategorysListForLAForm(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getSubCategoryList(LandAcquisition obj) throws Exception;
	
	public List<LandAcquisition> getLandCategoryList() throws Exception;

	public List<LandAcquisition> getLandsList(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getIssueCatogoriesList() throws Exception;

	public boolean updateLandAcquisition(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getLandAcquisitionStatusList(LandAcquisition obj) throws Exception;

	public int getTotalRecords(LandAcquisition obj, String searchParameter) throws Exception;

	public List<LandAcquisition> getUnitsList() throws Exception;

	public List<LandAcquisition> getLaFileType() throws Exception;

	public String[] uploadLAData(List<LandAcquisition> lasList, LandAcquisition la) throws Exception;

	public List<LandAcquisition> getLaLandStatus() throws Exception;

	public List<LandAcquisition> getLandAcquisitionList(LandAcquisition dObj) throws Exception;

	public List<LandAcquisition> geprivateIRAList(String la_id) throws Exception;

	public List<LandAcquisition> getPrivateValList(String la_id) throws Exception;

	public List<LandAcquisition> getPrivateLandList(String la_id) throws Exception;

	public List<LandAcquisition> getGovList(String la_id) throws Exception;

	public List<LandAcquisition> getForestList(String la_id) throws Exception;

	public List<LandAcquisition> getRailwayList(String la_id) throws Exception;

	public boolean checkSurveyNumber(String survey_number, String village_id,String la_id) throws Exception;

	public List<LandAcquisition> getLADetails(LandAcquisition dObj) throws Exception;

	public List<LandAcquisition> getCoordinates(LandAcquisition obj) throws Exception;

	public List<LandAcquisition> getTalukaVillageCollectorList(LandAcquisition dObj) throws Exception;

	public List<LandAcquisition> getLandProcessProjectsList(LandAcquisition obj) throws Exception;

	public int getTotalLARecords(LandAcquisition obj, String searchParameter) throws Exception;
	
	 public List<LandAcquisition> getPrivateLandExportList(LandAcquisition dObj) throws Exception;
	 
	 public List<TreeRow> getPrivateTreesExportList(LandAcquisition dObj) throws Exception;
	 
	  public  List<LandAcquisition> getGovernmentLandExportList(LandAcquisition dObj) throws Exception;
	   public  List<LandAcquisition> getForestLandExportList(LandAcquisition dObj) throws Exception;

	public List<LandAcquisition> getLandAcquisitionProcessList(LandAcquisition obj, int startIndex, int offset,
			String searchParameter) throws Exception;
	//public LandAcquisitionProcess getLandAcquisitionProcessForm(LandAcquisitionProcess obj);

	public List<LandAcquisitionProcess> getLandProcessProjectsList(LandAcquisitionProcess obj) throws Exception;
}
