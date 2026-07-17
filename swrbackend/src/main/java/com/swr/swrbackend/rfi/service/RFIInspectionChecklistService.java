package com.swr.swrbackend.rfi.service;




import com.swr.swrbackend.rfi.dto.RFIInspectionChecklistDTO;


public interface RFIInspectionChecklistService{


	//	public void saveChecklistWithFiles(InspectionRequest requests, String deptFk) throws Exception;
    
	    public RFIInspectionChecklistDTO getChecklist(Long rfiId, String enclosureName);
	    
	  //  public void saveChecklistWithFiles(RFIInspectionChecklistDTO dto,String deptFk) ;

		public void saveChecklistWithFiles(RFIInspectionChecklistDTO dto,String deptFk);
}
