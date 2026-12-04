package com.er.erbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.DTO.BankGuarantee;
import com.er.erbackend.DTO.Contract;
import com.er.erbackend.DTO.Insurence;
import com.er.erbackend.DTO.User;
import com.er.erbackend.dms.dto.ContractDTO;
import com.er.erbackend.entity.DocumentRepository;
import com.er.erbackend.entity.Mail;

public interface IContractRepo {

	List<Contract> getDepartmentList() throws Exception;
	
	public List<Contract> getDesignationsFilterList(Contract obj) throws Exception;
	
	public List<Contract> getDyHODDesignationsFilterList(Contract obj) throws Exception;
	
	public List<Contract> contractorsFilterList(Contract obj)throws Exception;
	
	public List<Contract> getContractStatusFilterListInContract(Contract obj) throws Exception;
	
	public List<Contract> getStatusFilterListInContract(Contract obj) throws Exception;

	public List<Contract> contractList(Contract obj)throws Exception;
	
	public List<Contract> getProjectsListForContractForm(Contract obj) throws Exception;
	
	public List<Contract> getWorkListForContractForm(Contract obj) throws Exception;
	
	public List<Contract> getContractFileTypeList(Contract obj) throws Exception;
	
	public List<User> setHodList()throws Exception;
	
	public List<User> getDyHodList() throws Exception;
	
	public List<Contract> getContractorsList()throws Exception; 
	
	public List<Contract> getContractTypeList()throws Exception;

	public List<Contract> getInsurenceTypeList()throws Exception;
	
	public List<BankGuarantee> bankGuarantee()throws Exception;

	public List<Insurence> insurenceType()throws Exception;

	public List<Contract> getResponsiblePeopleList(Contract obj) throws Exception;
	
	public List<Contract> getUnitsList(Contract obj) throws Exception;
	
	public List<Contract> getContractStatus() throws Exception;
	
	public Contract getContract(Contract obj)throws Exception;
	
	public List<Contract> getBankNameList(Contract obj) throws Exception;

	public List<Contract> getContractStatusType(Contract obj)throws Exception;
	
	public String addContract(Contract contract)throws Exception;
	
	public List<Contract> getExecutivesListForContractForm(Contract obj) throws Exception;
	
	public List<Contract> getHodList(Contract obj) throws Exception;

	public List<Contract> getDyHodList(Contract obj) throws Exception;

	public List<Contract> contractListForExport(Contract contract) throws Exception;

	public List<Contract> contractRevisionsList(Contract contract) throws Exception;

	public List<Contract> contractBGList(Contract contract) throws Exception;

	public List<Contract> contractInsuranceList(Contract contract) throws Exception;

	public List<Contract> contractMilestoneList(Contract contract) throws Exception;

	 public List<ContractDTO> findAllContracts();

	  public List<ContractDTO> findContractsByUserId(String userId);

	   public List<ContractDTO> findContractsForOtherUsers(String userId);
	   
		public String updateContract(Contract contract)throws Exception;

		List<Contract> getProjectsListForFilter(Contract obj) throws Exception;

		Contract findContractById(String contractId);

		List<Mail> findMailsByReferencePrefix(String prefix);

		Optional<Contract> findByContractId(String contractId);

		List<Contract> findContractsByResponsibleUser(String userId);

		List<Contract> findContractsByContractorId(String recipientContractorId);


		List<Contract> findRecipientsByContractShortName(
		        String contractShortName
		);
		Optional<Contract> findByContractShortName(String contractShortName);

		Optional<String> findContractorShortCodeByContractId(String contractId);

		Optional<String> findContractorShortCodeByUserAndContract(String senderUserId,
				String senderContractId);
		
		
	    }

