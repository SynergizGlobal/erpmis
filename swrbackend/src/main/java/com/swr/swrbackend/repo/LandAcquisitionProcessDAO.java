package com.swr.swrbackend.repo;

import com.swr.swrbackend.DTO.LandAcquisition;
import com.swr.swrbackend.reference.model.LandAcquisitionProcess;
import java.util.List;
import java.util.Map;

public interface LandAcquisitionProcessDAO {

    boolean insertLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception;

    boolean updateLandAcquisitionProcess(LandAcquisitionProcess process) throws Exception;

	List<LandAcquisitionProcess> getLandAcquisitionList(String project_id, String la_file_type,String searchValue, int start, int length);

	long getLandAcquisitionCount(String project_id, String la_file_type, String searchValue);

	boolean isProjectAlreadyExists(String projectId) throws Exception;
	
	public List<LandAcquisition> getLandProcessProjectsList(LandAcquisition obj) throws Exception;
	
	public LandAcquisitionProcess getLandAcquisitionProcessForm(LandAcquisitionProcess obj);

	public List<LandAcquisitionProcess> getLandProcessProjectsList(LandAcquisitionProcess obj) throws Exception;
	
	public int getTotalLARecords(LandAcquisition obj, String searchParameter) throws Exception;

	public List<LandAcquisition> getLandAcquisitionProcessList(LandAcquisition obj, int startIndex, int offset,
			String searchParameter) throws Exception;

}
