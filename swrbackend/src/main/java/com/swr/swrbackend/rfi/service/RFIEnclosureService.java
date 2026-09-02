package com.swr.swrbackend.rfi.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.rfi.dto.EnclosureFileDto;
import com.swr.swrbackend.rfi.dto.InspectionStatus;
import com.swr.swrbackend.rfi.dto.RFIInspectionAutofillDTO;
import com.swr.swrbackend.rfi.dto.RfiEnclosureDTO;
import com.swr.swrbackend.rfi.dto.TestType;

public interface RFIEnclosureService {
	String uploadEnclosureFile(Long rfiId, String deptFk, String enclosureName, MultipartFile file, String description);
    
    public RFIInspectionAutofillDTO getAutofillData(Long rfiId);

    public void processConfirmation(InspectionStatus status, TestType testType,
			List<MultipartFile> files);

    public List<EnclosureFileDto> getEnclosures(Long rfiId);


//	int deleteFilesForEnclosure(Long rfiId, String deptFk, String enclosureName);



//	boolean deleteFileById(Long id, String deptFk);



    void deleteSingleFile(
            Long enclosureUploadedFileId,
            String deptFk
    );
    
	public List<RfiEnclosureDTO> getRfiEnclosures(String rfiCategory,List<String> rfiDescription);







	

	
}