package com.swr.swrbackend.dms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class DocumentFolderGridDTO {
private Long id; 
private String fileName;
private String filePath;
private String fileType;
private String revisionNo;
}
