package com.swr.swrbackend.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.swr.swrbackend.DTO.InboxMailDTO.InboxMailDTOBuilder;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MailAttachmentDTO {

    private Long id;
    private Long mailId;


    private String attachmentType;

    private String fileName;

    private String fileType;

    private String fileExtension;

    private Long fileSize;

    private String filePath;

    private String storageFileName;

    private Long repositoryDocuments;

    private String fileHash;

    private LocalDateTime createdAt;

    private Long linkedDocuments;

	
}