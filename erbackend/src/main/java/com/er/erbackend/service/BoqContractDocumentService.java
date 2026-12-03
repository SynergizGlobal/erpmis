package com.er.erbackend.service;

import java.util.List;
import org.springframework.web.multipart.MultipartHttpServletRequest;
import com.er.erbackend.DTO.BoqContractDocumentResponseDTO;
import com.er.erbackend.DTO.BoqContractDocumentUploadRequest;


public interface BoqContractDocumentService {

	List<BoqContractDocumentResponseDTO> uploadDocuments(BoqContractDocumentUploadRequest request,
			MultipartHttpServletRequest multipartRequest) throws Exception;

	List<BoqContractDocumentResponseDTO> getDocumentsByProjectAndContract(String projectId, String contractId)
			throws Exception;

	BoqContractDocumentResponseDTO getDocumentById(Long id) throws Exception;

	boolean deleteDocument(Long id) throws Exception;
}