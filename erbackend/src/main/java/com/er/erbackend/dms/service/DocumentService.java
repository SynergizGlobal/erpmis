package com.er.erbackend.dms.service;

import java.lang.reflect.InvocationTargetException;
import java.util.List;
import java.util.Map;

import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import com.er.erbackend.dms.dto.DocumentDTO;
import com.er.erbackend.dms.dto.DocumentGridDTO;
import com.er.erbackend.dms.dto.DocumentRevisionDTO;
import com.er.erbackend.dms.dto.MetaDataDto;
import com.er.erbackend.dms.dto.NotRequiredDTO;
import com.er.erbackend.dms.dto.SaveMetaDataDto;
import com.er.erbackend.dms.dto.SendDocumentDTO;
import com.er.erbackend.dms.entity.DocumentRevision;
import com.er.erbackend.entity.User;

public interface DocumentService {

    void saveDocument(DocumentDTO dto, MultipartFile file) throws Exception;

    ResponseEntity<Resource> downloadDocument(Long id) throws Exception;

    void updateDocument(Long id, DocumentDTO dto, MultipartFile file) throws Exception;

    public String saveOrSendDocument(SendDocumentDTO dto, String userId, String baseUrl);

    List<DocumentRevisionDTO> getDocumentVersions(String fileNumber);

    void sendDocument(SendDocumentDTO dto);

    public void markNotRequired(NotRequiredDTO notRequiredDto, String userId);

	void saveMultipleDocuments(DocumentDTO dto, List<MultipartFile> files) throws Exception;

	public void processBulkZip(Long id, MultipartFile zipFile,
            Map<Long, List<DocumentDTO>> bulkStore) throws Exception;

     public DocumentDTO uploadFileWithMetaData( DocumentDTO documentDto,
	    		List<MultipartFile> files, String userId) ;
	 
	 public List<Map<String, MetaDataDto>> validateMetadata(List<List<String>> rows, String userId, String userRoleName) throws NoSuchMethodException, SecurityException, IllegalAccessException, InvocationTargetException;

     public Long saveMetadata(List<SaveMetaDataDto> dto, String string);
      
     public Long getMetadata(String string);
     
     public String saveZipFileAndCreateDocuments(Long uploadId, MultipartFile file, String userId);

     public List<DocumentGridDTO> getFilteredDocuments(Map<Integer, List<String>> columnFilters, int start, int length, User user);

	public long countFilteredDocuments(Map<Integer, List<String>> columnFilters, User user);

	public long countAllFiles(User user);
}