package com.er.erbackend.DTO;

import java.math.BigDecimal;

/** One BOQ item of an Accepted LOA (maps to table boq_accepted_loa). */
public class LoaItem {
    public Long id;
    public Long documentId;
    public String projectId, contractId;
    public int scheduleIndex;          // links to LoaSchedule within the same extraction
    public Long loaScheduleId;
    public int serialNo;               // SN inside the schedule
    public String boqType;             // SOR / NS (from the schedule)
    public String scheduleCodeDesc, scheduleType, sorDirectory, chapterName;
    public String itemType, itemCode, itemDescription, qtyUnit;
    public BigDecimal itemQty, unitRate, basicValue, esclPercent, advtValue, bidRate, acceptedRate;
    public String rateType;            // At Par / Below / Above (item level, from the Escl column)
    public String aboveBelow;          // Below / Above (schedule bid direction)
    public String remarks;
    public int sourcePage;
    public String validationStatus = "OK";   // OK / WARNING / ERROR
    public String validationMessage;
    public boolean active = true;

    public void warn(String msg) {
        if (!"ERROR".equals(validationStatus)) validationStatus = "WARNING";
        validationMessage = validationMessage == null ? msg : validationMessage + "; " + msg;
    }
}
