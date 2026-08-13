package com.swr.swrbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.DTO.LandAcquisition.TreeRow;
import com.swr.swrbackend.reference.model.LandAcquisitionProcess;
import com.swr.swrbackend.repo.ILandAquisitionRepo;

import jakarta.transaction.Transactional;

@Service
public class LandAquisitionService implements ILandAquisitionService {

	@Autowired
		ILandAquisitionRepo repo;

	@Override
	public List<LandAcquisition> getLandSectionDetails(LandAcquisition obj) throws Exception {
	    return repo.getLandSectionDetails(obj);
	}
	
	@Override
	public List<LandAcquisition> getLandAcquisitionList(LandAcquisition obj, int startIndex, int offset, String searchParameter) throws Exception {
		return repo.getLandAcquisitionList(obj,startIndex,offset,searchParameter);
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionWorksList(LandAcquisition obj) throws Exception {
		return repo.getLandAcquisitionWorksList(obj);
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionVillagesList(LandAcquisition obj) throws Exception {
		return repo.getLandAcquisitionVillagesList(obj);
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionTypesOfLandsList(LandAcquisition obj) throws Exception {
		return repo.getLandAcquisitionTypesOfLandsList(obj);
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionSubCategoryList(LandAcquisition obj) throws Exception {
		return repo.getLandAcquisitionSubCategoryList(obj);
	}

	@Override
	public List<LandAcquisition> getStatusList() throws Exception {
		return repo.getStatusList();
	}

	@Override
	public List<LandAcquisition> getAllLandSectionDetailsForTemplate() throws Exception {
	    return repo.getAllLandSectionDetailsForTemplate();
	}
	
	@Override
	public LandAcquisition getLandAcquisitionForm(LandAcquisition obj) throws Exception {
		return repo.getLandAcquisitionForm(obj);
	}

	@Override
	public boolean addLandAcquisition(LandAcquisition obj) throws Exception {
		return repo.addLandAcquisition(obj);
	}

	@Override
	public List<LandAcquisition> getWorkListForLAForm(LandAcquisition obj) throws Exception {
		return repo.getWorkListForLAForm(obj);
	}
	
	@Override
	public List<LandAcquisition> getCoordinates(LandAcquisition obj) throws Exception {
		return repo.getCoordinates(obj);
	}	

	@Override
	public List<LandAcquisition> getProjectsList(LandAcquisition obj) throws Exception {
		return repo.getProjectsList(obj);
	}

	@Override
	public List<LandAcquisition> getLandsListForLAForm(LandAcquisition obj) throws Exception {
		return repo.getLandsListForLAForm(obj);
	}

	@Override
	public List<LandAcquisition> getSubCategorysListForLAForm(LandAcquisition obj) throws Exception {
		return repo.getSubCategorysListForLAForm(obj);
	}

	@Override
	public List<LandAcquisition> getSubCategoryList(LandAcquisition obj) throws Exception {
		return repo.getSubCategoryList(obj);
	}
	
	@Override
	public List<LandAcquisition> getLandCategoryList() throws Exception {
	    return repo.getLandCategoryList();
	}
	
	@Override
	public List<LandAcquisition> getLandsList(LandAcquisition obj) throws Exception {
		return repo.getLandsList(obj);
	}

	@Override
	public List<LandAcquisition> getIssueCatogoriesList() throws Exception {
		return repo.getIssueCatogoriesList();
	}

	@Override
	public boolean updateLandAcquisition(LandAcquisition obj) throws Exception {
		return repo.updateLandAcquisition(obj);
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionStatusList(LandAcquisition obj) throws Exception {
		return repo.getLandAcquisitionStatusList(obj);
	}

	@Override
	public int getTotalRecords(LandAcquisition obj, String searchParameter) throws Exception {
		return repo.getTotalRecords(obj,searchParameter);
	}

	@Override
	public List<LandAcquisition> getUnitsList() throws Exception {
		return repo.getUnitsList();
	}

	@Override
	public List<LandAcquisition> getLaFileType() throws Exception {
		return repo.getLaFileType();
	}

	@Override
	public String[] uploadLAData(List<LandAcquisition> lasList,LandAcquisition la) throws Exception {
		return repo.uploadLAData(lasList,la);
	}

	@Override
	public List<LandAcquisition> getLaLandStatus() throws Exception {
		return repo.getLaLandStatus();
	}

	@Override
	public List<LandAcquisition> getLandAcquisitionList(LandAcquisition dObj) throws Exception {
		return repo.getLandAcquisitionList(dObj);
	}

	@Override
	public List<LandAcquisition> geprivateIRAList(String la_id) throws Exception {
		return repo.geprivateIRAList(la_id);
	}

	@Override
	public List<LandAcquisition> getPrivateValList(String la_id) throws Exception {
		return repo.getPrivateValList(la_id);
	}

	@Override
	public List<LandAcquisition> getPrivateLandList(String la_id) throws Exception {
		return repo.getPrivateLandList(la_id);
	}

	@Override
	public List<LandAcquisition> getGovList(String la_id) throws Exception {
		return repo.getGovList(la_id);
	}

	@Override
	public List<LandAcquisition> getForestList(String la_id) throws Exception {
		return repo.getForestList(la_id);
	}

	@Override
	public List<LandAcquisition> getRailwayList(String la_id) throws Exception {
		return repo.getRailwayList(la_id);
	}
	
	@Override
	public boolean checkSurveyNumber(String survey_number,String village_id,String la_id) throws Exception {
		return repo.checkSurveyNumber(survey_number,village_id,la_id);
	}

	@Override
	public List<LandAcquisition> getLADetails(LandAcquisition dObj) throws Exception {
		return repo.getLADetails(dObj);
	}

	@Override
	public List<LandAcquisition> getTalukaVillageCollectorList(LandAcquisition dObj) throws Exception {
		return repo.getTalukaVillageCollectorList(dObj);
	}
	
	@Override
	public List<LandAcquisition> getLandProcessProjectsList(LandAcquisition dObj) throws Exception {
		return repo.getLandProcessProjectsList(dObj);
	}

	@Override
	public int getTotalLARecords(LandAcquisition obj, String searchParameter) throws Exception {
		return repo.getTotalLARecords(obj,searchParameter);
	}
	
	  @Override
	    public List<LandAcquisition> getPrivateLandExportList(LandAcquisition dObj) throws Exception {
	        return repo.getPrivateLandExportList(dObj);
	    }

	    @Override
	    public List<TreeRow> getPrivateTreesExportList(LandAcquisition dObj) throws Exception {
	        return repo.getPrivateTreesExportList(dObj);
	    }

	    @Override
	    public List<LandAcquisition> getGovernmentLandExportList(LandAcquisition dObj) throws Exception {
	        return repo.getGovernmentLandExportList(dObj);
	    }

	    @Override
	    public List<LandAcquisition> getForestLandExportList(LandAcquisition dObj) throws Exception {
	        return repo.getForestLandExportList(dObj);
	    }

	@Override
	public List<LandAcquisition> getLandAcquisitionProcessList(LandAcquisition obj, int startIndex, int offset,
			String searchParameter) throws Exception {
		return repo.getLandAcquisitionProcessList(obj,startIndex,offset,searchParameter);
	}

	/*
	 * @Override public LandAcquisitionProcess
	 * getLandAcquisitionProcessForm(LandAcquisitionProcess obj) { return
	 * repo.getLandAcquisitionProcessForm(obj); }
	 */
	
	@Override
	public List<LandAcquisitionProcess> getLandProcessProjectsList(LandAcquisitionProcess obj) throws Exception 
	{
		return repo.getLandProcessProjectsList(obj);
	}
	
}
