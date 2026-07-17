package com.swr.swrbackend.rfi.service;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

import org.springframework.web.bind.annotation.RequestBody;

import com.swr.swrbackend.rfi.dto.RfiLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFetchDTO;
import com.swr.swrbackend.rfi.dto.RfiLogWrappedDTO;

public interface RfiLogService {
	
	
	public List<RfiLogDTO> listAllRfiLog(RfiLogFetchDTO obj);

	public  RfiLogWrappedDTO getRfiDetails(Long rfiId);

	public File getSignedPdfByTxnId(String txnId) throws FileNotFoundException;
	
	
	public List<String> getProjectsFilter(@RequestBody RfiLogFetchDTO obj,String contract);

	public List<String> getContractsFilter(@RequestBody RfiLogFetchDTO obj,String project);


	


}
