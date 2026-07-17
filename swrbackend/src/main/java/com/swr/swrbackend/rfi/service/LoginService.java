package com.swr.swrbackend.rfi.service;

import java.util.List;
import java.util.Map;

import com.swr.swrbackend.rfi.dto.AllowedContractDTO;
import com.swr.swrbackend.rfi.dto.ContractDesignationEngineersDTO;
import com.swr.swrbackend.entity.User;



public interface LoginService {

//	User authenticate(String username, String password) throws Exception;

	void updateSessionId(String userId, String sessionId);

	boolean isValidUser(String userName);
	
//	List<Map<String, String>> getUserNamesOfRegularUsers();

//	List<String> getAllowedContractIds(User user);

	List<AllowedContractDTO> getAllowedContractsWithDesignation(User user);


	List<ContractDesignationEngineersDTO> getDesignationWithEngineers(User user);


	List<Map<String, String>> getUserNamesOfRegularUsers();

	String resolveLoginDepartment(User user);







}
