package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;

public interface BillItemDTO {

    Long getItemId();

    Long getScheduleId();

    String getScheduleName();

    Integer getSerialNo();

    String getDescription();

    String getCode();

    BigDecimal getQuantity();

    String getUnit();
}
