package com.er.erbackend.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.Design;
import com.er.erbackend.DTO.RevisionCheckDTO;
import com.er.erbackend.repo.DesignRepository;
import com.er.erbackend.repo.IDesignRepo;

import jakarta.transaction.Transactional;
@Service
public class DesignService implements IDesignService {
	@Autowired
	DesignRepository designDao;
	
	@Override
	public List<Design> structureList() throws Exception{
		return designDao.structureList();
	}

		
	@Override
	public List<Design> getDesigns(Design obj) throws Exception {
		return designDao.getDesigns(obj);
	}

	@Override
	public List<Design> getDesignRevisions(Design obj) throws Exception
	{
		return designDao.getDesignRevisions(obj);
	}
	
	@Override
	public List<Design> getDesignsList(Design obj, int startIndex, int offset, String searchParameter) throws Exception {
		return designDao.getDesignsList(obj,startIndex,offset,searchParameter);
	}

	@Override
	public int getTotalRecords(Design obj, String searchParameter) throws Exception {
		return designDao.getTotalRecords(obj,searchParameter);
	}
	
	@Override
	public List<Design> drawingTypeList() throws Exception{
	return designDao.drawingTypeList();
	}
	
	@Override
	public List<Design> getDepartmentList() throws Exception{
		return designDao.getDepartmentList();
	}
	
	
	@Override
	public List<Design> getDepartmentsByOrganization(String organization, String contract) throws Exception {
	    return designDao.getDepartmentsByOrganization(organization, contract);
	}

	@Override
	public List<Design> getOfficialsByDepartment(String department, String organization, String contractId) throws Exception {
	    return designDao.getOfficialsByDepartment(department, organization, contractId);
	}

	@Override
	public List<Design> getStageByDrawingType(String drawingType) throws Exception {
	    return designDao.getStageByDrawingType(drawingType);
	}

	@Override
	public Design getDesignDetails(Design obj) throws Exception{
		return designDao.getDesignDetails(obj);
	}
	@Override
	public List<Design> getContractList() throws Exception{
		return designDao.getContractList();
	}
	
	@Override
	public List<Design> getPreparedByList() throws Exception{
		return designDao.getPreparedByList();
	}
	
	@Override
	public List<Design> getRevisionStatuses() throws Exception{
		return designDao.getRevisionStatuses();
	}
	
	@Override
	public List<Design> getAsBuiltStatuses()throws Exception{
		return designDao.getAsBuiltStatuses();
	}

	@Override
	public String addDesign(Design obj) throws Exception {
		return designDao.addDesign(obj);
	}

	@Override
	public String updateDesign(Design obj) throws Exception {
		return designDao.updateDesign(obj);
	}

	@Override
	public int uploadDesigns(List<Design> designsList) throws Exception {
		return designDao.uploadDesigns(designsList);
	}

	@Override
	public List<Design> getHodListFilter(Design obj) throws Exception {
		return designDao.getHodListFilter(obj);
	}

	@Override
	public List<Design> getDepartmentListFilter(Design obj) throws Exception {
		return designDao.getDepartmentListFilter(obj);
	}

	@Override
	public List<Design> getContractListFilter(Design obj) throws Exception {
		return designDao.getContractListFilter(obj);
	}

	@Override
	public List<Design> getStructureListFilter(Design obj) throws Exception {
		return designDao.getStructureListFilter(obj);
	}

	@Override
	public List<Design> getDrawingTypeListFilter(Design obj) throws Exception {
		return designDao.getDrawingTypeListFilter(obj);
	}

	@Override
	public List<Design> getWorksListFilter(Design obj) throws Exception {
		return designDao.getWorksListFilter(obj);
	}

	@Override
	public List<Design> getProjectsListForDesignForm(Design obj) throws Exception {
		return designDao.getProjectsListForDesignForm(obj);
	}

	@Override
	public List<Design> getWorkListForDesignForm(Design obj) throws Exception {
		return designDao.getWorkListForDesignForm(obj);
	}
	
	@Override
	public List<Design> getComponentsforDesign(Design obj) throws Exception{
		return designDao.getComponentsforDesign(obj);
	}

	@Override
	public List<Design> getContractsListForDesignForm(Design obj) throws Exception {
		return designDao.getContractsListForDesignForm(obj);
	}

	@Override
	public boolean saveDesignDataUploadFile(Design design) throws Exception {
		return designDao.saveDesignDataUploadFile(design);
	}

	@Override
	public List<Design> getDesignUploadsList(Design obj) throws Exception {
		return designDao.getDesignUploadsList(obj);
	}

	@Override
	public List<Design> getHodList(Design obj) throws Exception {
		return designDao.getHodList(obj);
	}

	@Override
	public List<Design> getDyHodList(Design obj) throws Exception {
		return designDao.getDyHodList(obj);
	}

	@Override
	public List<Design> getApprovingRailwayList() throws Exception {
		return designDao.getApprovingRailwayList();
	}

	@Override
	public List<Design> getApprovalAuthority() throws Exception {
		return designDao.getApprovalAuthority();
	}

	@Override
	public List<Design> getStage() throws Exception {
	    return designDao.getStage();
	}
	
	@Override
	public List<Design> getSubmitted() throws Exception {
		return designDao.getSubmitted();
	}

	@Override
	public List<Design> getSubmssionpurpose() throws Exception {
		return designDao.getSubmssionpurpose();
	}

	@Override
	public List<Design> getDesignFileType() throws Exception {
		return designDao.getDesignFileType();
	}

	@Override
	public List<Design> getStructureId() throws Exception {
		return designDao.getStructureId();
	}

	@Override
	public int uploadDesignsNew(List<Design> designsList) throws Exception {
		return designDao.uploadDesignsNew(designsList);
	}
	
	@Override
	public List<Design> componentList() throws Exception{
		return designDao.componentList();
	}	
	
	@Override
	public List<Design> getStructureIdsforDesign(Design obj) throws Exception{
		return designDao.getStructureIdsforDesign(obj);
	}

	@Override
	public List<Design> getP6ActivitiesData(Design obj) throws Exception {
		return designDao.getP6ActivitiesData(obj);
	}

	@Override
	public boolean updateDesignStatusBulk(Design obj) throws Exception {
		return designDao.updateDesignStatusBulk(obj);
	}

	@Override
	public List<Design> getDesignUpdateStructures(Design obj) throws Exception {
		return designDao.getDesignUpdateStructures(obj);
	}

	@Override
	public List<Design> getStructureTypesforDesign(Design obj) throws Exception {
		return designDao.getStructureTypesforDesign(obj);
	}

	@Override
	public List<Design> getStructureTypeListFilter(Design obj) throws Exception {
		return designDao.getStructureTypeListFilter(obj);
	}

	@Override
	public List<Design> getStructureIdsListFilter(Design obj) throws Exception {
		return designDao.getStructureIdsListFilter(obj);
	}

	@Override
	public int getTotalDrawingRepositoryRecords(Design obj, String searchParameter) throws Exception {
		return designDao.getTotalDrawingRepositoryRecords(obj,searchParameter);
	}

	@Override
	public List<Design> getDrawingRepositoryDesignsList(Design obj, int startIndex, int offset, String searchParameter)
			throws Exception {
		return designDao.getDrawingRepositoryDesignsList(obj,startIndex,offset,searchParameter);
	}
	
	
	@Override
	public List<Design> getOfficialsByAuthority(String authority) throws Exception {
	    return designDao.getOfficialsByAuthority(authority);
	}
	
	@Override
	public List<Design> getDrawingApprovalMatrix(String drawingType) throws Exception {
	    return designDao.getDrawingApprovalMatrix(drawingType);
	}
	
	@Override
	public List<Design> getOrganizationsByDrawingType(String drawingType, String stage, String designId) throws Exception {

	    return designDao.getOrganizationsByDrawingType(drawingType, stage, designId);
	}
	
	@Override
	public List<Design> getDesignsForExport(Design obj) throws Exception {
	    return designDao.getDesignsForExport(obj);
	}
	@Override
	public List<Design> getDesignStatusForExport(Design obj) throws Exception {
	    return designDao.getDesignStatusForExport(obj);
	}

	@Override
	public Map<String, Integer> uploadDesignsFromExcel(MultipartFile file, String userId) throws Exception {
	    return designDao.uploadDesignsFromExcel(file, userId);
	}
	
	@Override
	public String getSubmitterEmail(String designId) throws Exception {
		 return designDao.getSubmitterEmail(designId);
	}	

	@Override
	public List<Design> getDesignOverviewStructurewise(Design obj) throws Exception {
		return designDao.getDesignOverviewStructurewise(obj);
	}

	@Override
	public List<Design> getDesignOverviewDetails(Design obj) throws Exception {
		return designDao.getDesignOverviewDetails(obj);
	}
}
