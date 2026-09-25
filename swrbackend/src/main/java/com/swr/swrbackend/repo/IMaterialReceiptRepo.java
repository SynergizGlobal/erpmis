package com.swr.swrbackend.repo;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.dao.DataAccessException;
import org.springframework.web.multipart.MultipartFile;

import com.swr.swrbackend.DTO.FilterOptionsResponse;
import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.MaterialReceipt;
import com.swr.swrbackend.DTO.MaterialReceiptDto;
import com.swr.swrbackend.DTO.MaterialReceiptItemTestInfo;
import com.swr.swrbackend.DTO.MaterialReceiptViewDTO;
import com.swr.swrbackend.DTO.PagedResponse;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.ReceiptDocumentViewDTO;
import com.swr.swrbackend.DTO.ReceiptItemDto;
import com.swr.swrbackend.DTO.ReceiptItemViewDTO;
import com.swr.swrbackend.DTO.ReferenceItem;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;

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
}