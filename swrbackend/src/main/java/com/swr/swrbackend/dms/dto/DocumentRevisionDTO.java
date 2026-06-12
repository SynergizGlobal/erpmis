package com.swr.swrbackend.dms.dto;

import lombok.AllArgsConstructor;

import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DocumentRevisionDTO {
	private String fileName;
	private String fileNumber;
	private String RevisionNo;
	private String filePath;
	private String fileType;
	private String updatedBy;
}
