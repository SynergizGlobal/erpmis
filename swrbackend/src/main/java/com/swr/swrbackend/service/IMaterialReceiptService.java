package com.swr.swrbackend.service;

import java.util.List;



import org.springframework.web.multipart.MultipartFile;

import com.itextpdf.io.exceptions.IOException;
import com.swr.swrbackend.DTO.FilterOptionsResponse;
import com.swr.swrbackend.DTO.MaterialDocumentDTO;
import com.swr.swrbackend.DTO.MaterialDropdownDTO;
import com.swr.swrbackend.DTO.MaterialItemImportDTO;
import com.swr.swrbackend.DTO.MaterialReceipt;
import com.swr.swrbackend.DTO.MaterialReceiptListRequestDTO;
import com.swr.swrbackend.DTO.MaterialReceiptRequestDTO;
import com.swr.swrbackend.DTO.MaterialReceiptViewDTO;
import com.swr.swrbackend.DTO.PagedResponse;
import com.swr.swrbackend.DTO.ProjectDropdownDTO;
import com.swr.swrbackend.DTO.QualityInspectionRequestDTO;
import com.swr.swrbackend.DTO.ReceiptDecisionRequestDTO;
import com.swr.swrbackend.DTO.SectionDropdownDTO;
import com.swr.swrbackend.dms.dto.ContractDTO;

import jakarta.xml.bind.ValidationException;

public interface IMaterialReceiptService  {

	List<ProjectDropdownDTO> getProjectsListForQualityInspection(QualityInspectionRequestDTO requestDTO)throws Exception;

	List<SectionDropdownDTO> getSections(String projectId)throws Exception;

	List<ContractDTO> getContractsListForQualityInspection(QualityInspectionRequestDTO requestDTO) throws Exception;

	List<MaterialDropdownDTO> getMaterialsList();

	List<MaterialDocumentDTO> getDocumentsByMaterialNames(List<String> materialNames);

	List<MaterialItemImportDTO> parseExcel(MultipartFile file)throws Exception;

	byte[] generateTemplate() throws IOException, java.io.IOException;

	String saveMaterialReceipt(MaterialReceiptRequestDTO requestDTO) throws ValidationException;

	void decideMaterialReceipt(ReceiptDecisionRequestDTO requestDTO) throws ValidationException ;

	PagedResponse<MaterialReceipt> materialReceiptList(MaterialReceipt obj) throws Exception;

	FilterOptionsResponse getFilterOptions(MaterialReceipt obj)throws Exception;

	MaterialReceiptViewDTO getMaterialReceiptDetail(String receiptId, MaterialReceiptListRequestDTO requestDTO);

	String getDocumentFilePath(Integer docId);

}
