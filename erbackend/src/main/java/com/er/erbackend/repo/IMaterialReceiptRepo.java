package com.er.erbackend.repo;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.dao.DataAccessException;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.DTO.FilterOptionsResponse;
import com.er.erbackend.DTO.MaterialDocumentDTO;
import com.er.erbackend.DTO.MaterialDropdownDTO;
import com.er.erbackend.DTO.MaterialReceipt;
import com.er.erbackend.DTO.MaterialReceiptDto;
import com.er.erbackend.DTO.MaterialReceiptItemTestInfo;
import com.er.erbackend.DTO.MaterialReceiptViewDTO;
import com.er.erbackend.DTO.PagedResponse;
import com.er.erbackend.DTO.ProjectDropdownDTO;
import com.er.erbackend.DTO.QualityInspectionRequestDTO;
import com.er.erbackend.DTO.ReceiptDocumentViewDTO;
import com.er.erbackend.DTO.ReceiptItemDto;
import com.er.erbackend.DTO.ReceiptItemViewDTO;
import com.er.erbackend.DTO.ReferenceItem;
import com.er.erbackend.DTO.SectionDropdownDTO;
import com.er.erbackend.dms.dto.ContractDTO;
import com.er.erbackend.rfi.dto.TestDropdownDTO;

import jakarta.xml.bind.ValidationException;

public interface IMaterialReceiptRepo {

	List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO) throws Exception;

	List<SectionDropdownDTO> getSections(String projectId)throws Exception;

	List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO)throws Exception;

	List<MaterialDropdownDTO> getMaterialsList();
	
	List<MaterialDocumentDTO> getDocumentsByMaterialNames(List<String> materialNames);

	List<ReferenceItem> findAllMaterials();

	List<ReferenceItem> findAllUoms();

	String save(MaterialReceiptDto dto, String userId, String userName, String userRoleCode, boolean isResubmission) throws DataAccessException, ValidationException;

	String getStatus(String receiptId);

	List<String> getMandatoryDocTypes(List<ReceiptItemDto> items);

	String store(MultipartFile multipartFile);

    void updateItemVerification(Integer itemId, BigDecimal verifiedQty, String remarks,String itemDecision);
    int getRevisionNo(String receiptId);
//    void recordDecision(String receiptId, String status, String decision,
//                         String remarks, String engineerId, String engineerName, int roundNo);

	PagedResponse<MaterialReceipt> getmaterialReceiptList(MaterialReceipt obj)throws Exception;

	FilterOptionsResponse getFilterOptions(MaterialReceipt obj) throws Exception;

	MaterialReceiptViewDTO getReceiptHeader(String receiptId);

	boolean checkReceiptAccess(String receiptId, String userId, String userRoleCode);

	List<ReceiptItemViewDTO> getReceiptItems(String receiptId);

	List<ReceiptDocumentViewDTO> getReceiptDocuments(String receiptId);

	String getDocumentFilePath(Integer docId);

	void recordDecision(String receiptId, String string, String string2, String remarks, String engineerId,
			String userName);

	MaterialReceiptItemTestInfo getItemInfoForTestGeneration(Integer itemId);

    List<TestDropdownDTO> getTestsByMaterial(String materialCode);
}