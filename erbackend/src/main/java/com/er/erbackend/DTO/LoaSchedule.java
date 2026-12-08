package com.er.erbackend.DTO;

import java.math.BigDecimal;

/** Schedule line of an Accepted LOA (maps to table boq_loa_schedule). */
public class LoaSchedule {
    public Long id;
    public Long documentId;
    public int index;
    public String codeDesc, type, sorDirectory;
    public BigDecimal advtValue, bidRatePercent, bidAmount, schBidTotal;
    public String bidDirection;        // Below / Above
    public String validationMessage;
}
