package com.er.erbackend.DTO;

import java.math.BigDecimal;

/** Agreement details printed on page 1 (maps to table boq_agreement_header). */
public class AgreementHeader {
    public Long id;
    public Long documentId;
    public String tenderNumber, loaNumber, loaDate, contractorName, contractorCode, biddingStyle;
    public BigDecimal loaAmount, pgAmount, tenderAmount, rebate, advtTotal, schBidTotal;
}
