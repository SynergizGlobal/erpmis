package com.swr.swrbackend.DTO;

import lombok.Data;

@Data
public class MaterialReceiptItemTestInfo {
    private String projectId;
    private Integer sectionId;
    private String contractId;
    private String materialCode;
    private String materialName;
    private String batchLotNo;
}
