package com.er.erbackend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.er.erbackend.DTO.UtilityShifting;
import com.er.erbackend.repo.IUtilityShiftingRepo;

import jakarta.transaction.Transactional;

@Service
public class UtilityShiftingService implements IUtilityShiftingService {

	@Autowired
	private IUtilityShiftingRepo utilitiyShiftingRepo;
	@Override
	public List<UtilityShifting> getImpactedContractsListForUtilityShifting(UtilityShifting obj) throws Exception{
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getImpactedContractsListForUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getLocationListFilter(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getLocationListFilter(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityCategoryListFilter(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityCategoryListFilter(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityTypeListFilter(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityTypeListFilter(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityStatusListFilter(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityStatusListFilter(obj);
	}
	@Override
	public List<UtilityShifting> getHodListForUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getHodListForUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getReqStageList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getReqStageList(obj);
	}
	@Override
	public List<UtilityShifting> getImpactedElementList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getImpactedElementList(obj);
	}
	@Override
	public List<UtilityShifting> getProjectsListForUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getProjectsListForUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getContractsListForUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getContractsListForUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityTypeList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityTypeList(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityCategoryList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityCategoryList(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityExecutionAgencyList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityExecutionAgencyList(obj);
	}
	@Override
	public List<UtilityShifting> getImpactedContractList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getImpactedContractList(obj);
	}
	@Override
	public List<UtilityShifting> getRequirementStageList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getRequirementStageList(obj);
	}
	@Override
	public List<UtilityShifting> getUnitListForUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUnitListForUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityTypeListForUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityTypeListForUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getStatusListForUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getStatusListForUtilityShifting(obj);
	}
	@Override
	@Transactional
	public boolean addUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.addUtilityShifting(obj);
	}
	@Override
	public int getTotalRecords(UtilityShifting obj, String searchParameter) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getTotalRecords(obj, searchParameter);
	}
	@Override
	public List<UtilityShifting> getUtilityShiftingList(UtilityShifting obj, int startIndex, int offset,
			String searchParameter) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityShiftingList(obj, startIndex, offset, searchParameter);
	}
	@Override
	public UtilityShifting getUtilityShifting(UtilityShifting obj) throws Exception{
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityShifting(obj);
	}
	@Override
	@Transactional
	public boolean updateUtilityShifting(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.updateUtilityShifting(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityShiftingUploadsList(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityShiftingUploadsList(obj);
	}
	@Override
	public List<UtilityShifting> getUtilityShiftingList(UtilityShifting dObj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getUtilityShiftingList(dObj);
	}
	@Override
	public List<UtilityShifting> getRDetailsList(String utility_shifting_id) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getRDetailsList(utility_shifting_id);
	}
	@Override
	@Transactional
	public boolean saveUSDataUploadFile(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.saveUSDataUploadFile(obj);
	}
	@Override
	@Transactional
	public String[] uploadUtilityShiftingData(List<UtilityShifting> ussList, UtilityShifting us) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.uploadUtilityShiftingData(ussList, us);
	}
	@Override
	public boolean checkUtilityIdExists(String utilityShiftingId) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.checkUtilityIdExists(utilityShiftingId);
	}
	@Override
	public List<UtilityShifting> getProjectListFilter(UtilityShifting obj) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getProjectListFilter(obj);
	}
	@Override
	public List<UtilityShifting> getRDetailsListByIds(List<String> ids) throws Exception {
		// TODO Auto-generated method stub
		return utilitiyShiftingRepo.getRDetailsListByIds(ids);
	}

}
