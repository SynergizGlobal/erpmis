package com.er.erbackend.DTO;

import java.math.BigDecimal;

/** One Schedule G row: department x item category x sub-category x payment stage (table boq_schedule_g). */
public class ScheduleGRow {
    public Long id;
    public Long documentId;
    public String projectId, contractId;
    public String boqItem;                       // e.g. "G Project Lumpsum"
    public BigDecimal scheduleWeight;            // fractions: 88.350 % is stored as 0.8835
    public String department;
    public BigDecimal deptWeight;
    public String itemCategory;
    public String itemCategoryApplicable;        // Yes / No
    public String itemSubCategory;
    public BigDecimal itemWeight;
    public String paymentStage;
    public BigDecimal paymentStageWeight;
    public String paymentBasis;
    public String measurementUnit;
    public BigDecimal totalWeight;               // computed by the database (read only)
    public String remarks;
    public boolean deletedItem;
    public int sourcePage;
    public String validationStatus = "OK";
    public String validationMessage;
    public boolean active = true;

    public void warn(String msg) {
        if (!"ERROR".equals(validationStatus)) validationStatus = "WARNING";
        validationMessage = validationMessage == null ? msg : validationMessage + "; " + msg;
    }
}
