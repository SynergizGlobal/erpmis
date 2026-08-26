package com.swr.swrbackend.DTO;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailAttachmentDTO {

    private Long id;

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