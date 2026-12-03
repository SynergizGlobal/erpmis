package com.er.erbackend.service;

import java.util.List;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import com.er.erbackend.DTO.BoqContractDocumentGroupResponseDTO;
import com.er.erbackend.DTO.BoqContractDocumentResponseDTO;
import com.er.erbackend.DTO.BoqContractDocumentUploadRequest;
import org.springframework.core.io.Resource;

public interface BoqContractDocumentService {

	List<BoqContractDocumentResponseDTO> uploadDocuments(BoqContractDocumentUploadRequest request,
			MultipartHttpServletRequest multipartRequest) throws Exception;

	List<BoqContractDocumentResponseDTO> getDocumentsByProjectAndContract(String projectId, String contractId)
			throws Exception;

	BoqContractDocumentResponseDTO getDocumentById(Long id) throws Exception;

	boolean deleteDocument(Long id) throws Exception;

	Resource viewDocument(Long id) throws Exception;

	List<BoqContractDocumentGroupResponseDTO> getAllActiveDocumentsGrouped() throws Exception;
}