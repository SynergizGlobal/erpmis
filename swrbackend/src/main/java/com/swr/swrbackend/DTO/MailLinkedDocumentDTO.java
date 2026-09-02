package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MailLinkedDocumentDTO {

    private Long id;

    private Long documentId;
}