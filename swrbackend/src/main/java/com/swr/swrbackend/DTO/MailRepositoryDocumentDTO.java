package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailRepositoryDocumentDTO {

    private Long id;

    private Long documentId;

    private String documentName;

    private String fileName;

    private String filePath;

    private String category;
}