package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialDocumentDTO {
    private Long documentId;
    private String documentName;
    private boolean mandatory;
    private boolean checklist;
}