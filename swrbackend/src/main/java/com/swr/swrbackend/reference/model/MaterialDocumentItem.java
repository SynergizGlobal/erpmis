package com.swr.swrbackend.reference.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialDocumentItem {
    private Long documentId;
    private String documentName;
    private boolean mandatory;
    private boolean checklist;
}