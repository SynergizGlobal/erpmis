package com.swr.swrbackend.reference.model;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaterialMaster {
    private String materialCode;
    private String materialName;
    private String uom;
    private List<MaterialDocumentItem> documentList;
}