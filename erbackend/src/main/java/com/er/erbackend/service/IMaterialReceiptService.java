package com.er.erbackend.service;

import java.util.List;



import org.springframework.web.multipart.MultipartFile;

import com.itextpdf.io.exceptions.IOException;
import com.er.erbackend.DTO.FilterOptionsResponse;
import com.er.erbackend.DTO.MaterialDocumentDTO;
import com.er.erbackend.DTO.MaterialDropdownDTO;
import com.er.erbackend.DTO.MaterialItemImportDTO;
import com.er.erbackend.DTO.MaterialReceipt;
import com.er.erbackend.DTO.MaterialReceiptListRequestDTO;
import com.er.erbackend.DTO.MaterialReceiptRequestDTO;
import com.er.erbackend.DTO.MaterialReceiptViewDTO;
import com.er.erbackend.DTO.PagedResponse;
import com.er.erbackend.DTO.ProjectDropdownDTO;
import com.er.erbackend.DTO.QualityInspectionRequestDTO;
import com.er.erbackend.DTO.ReceiptDecisionRequestDTO;
import com.er.erbackend.DTO.SectionDropdownDTO;
import com.er.erbackend.dms.dto.ContractDTO;
import com.er.erbackend.rfi.dto.TestDropdownDTO;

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

    List<TestDropdownDTO> getTestsByMaterial(String materialCode);

}
