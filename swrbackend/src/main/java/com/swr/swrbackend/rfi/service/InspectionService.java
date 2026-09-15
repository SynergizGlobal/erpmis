package com.swr.swrbackend.rfi.service;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.rfi.constants.ESignStatus;
import com.swr.swrbackend.rfi.constants.InspectionSubmitResult;
import com.swr.swrbackend.rfi.dto.RFIInspectionRequestDTO;
import com.swr.swrbackend.rfi.dto.RfiInspectionDTO;
import com.swr.swrbackend.rfi.dto.SupportingDocDTO;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIInspectionDetails;

public interface InspectionService {
//	public RFIInspectionDetails getRFIIdTxnId(String espTxnID);

		
	public boolean SaveTxnIdSetEStatusCon(String txnId, Long rfiId,ESignStatus status);
		
	public void saveESignStatusCon(ESignStatus status, String txnID);
	
	public void saveESignStatusEngg(ESignStatus status, String txnID) ;

	public ESignStatus getEsignStatusEngg(Long rfiId);

	public String getLastTxnIdForRfi(Long rfiId);

	public RfiInspectionDTO getById(Long id);

	public Long startInspection(RFIInspectionRequestDTO dto, MultipartFile selfie,  MultipartFile testDocument,
			List<MultipartFile> supportingFiles, String deptFk) throws Exception;

	ResponseEntity<byte[]> generateSiteImagesPdf(Long id, String uploadedBy) throws IOException;

	public InspectionSubmitResult finalizeInspection(RFIInspectionRequestDTO dto, MultipartFile selfie,
														MultipartFile testDocument, List<MultipartFile> supportingFiles, String deptFk, String userName,String userId) throws Exception;
	
	public String UploadSiteImage(MultipartFile siteImage, Long rfiId, String deptFk);
	
	public String deleteSiteImgage(long rfiId, String img, String uploadedBy);

	public List<RFIInspectionRequestDTO> getInspectionsByRfiId(Long rfiId, String deptFk);


	public RFI getRFIIdTxnId(String espTxnID, String user);
	
	public RFI updateRFIIdTxnId(String espTxnID, String filePath, String user);
	
	public Map<String,String> getFileNameAndEsignStatus(String txnId);

	public RFIInspectionDetails getLatestInspectionByRfiId(Long id);
	
	public String getTxnId(Long id);
	
	public boolean SaveEngStatus(Long rfiId,ESignStatus status);


	public boolean removeSupportingFileByRfiId(Long rfiId, String fileName) throws IOException;

	public List<SupportingDocDTO> getSupportingFilesByRfiId(Long rfiId) throws Exception;

	public String uploadAttachment(Long rfiId, String description, MultipartFile file, String userId);

	public String getInspectionAccess(String userId, String permissionType);

}
