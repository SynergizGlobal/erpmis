package com.er.erbackend.rfi.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.rfi.dto.EnclosureFileDto;
import com.er.erbackend.rfi.dto.InspectionStatus;
import com.er.erbackend.rfi.dto.RFIInspectionAutofillDTO;
import com.er.erbackend.rfi.dto.RfiEnclosureDTO;
import com.er.erbackend.rfi.dto.TestType;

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