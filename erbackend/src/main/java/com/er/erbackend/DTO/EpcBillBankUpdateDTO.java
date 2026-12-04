package com.er.erbackend.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Data;

@Data
public class EpcBillBankUpdateDTO {

    private String co6Number;
    private LocalDate co6Date;

    private BigDecimal paidAmount;
    private LocalDate paidDate;

    private String returnReason;
    private LocalDate returnDate;
}