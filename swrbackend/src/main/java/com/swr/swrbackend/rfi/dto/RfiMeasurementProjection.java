package com.swr.swrbackend.rfi.dto;

import java.math.BigDecimal;

/*
 * Spring Data projection interface.
 * Lombok does not generate interface accessor methods, so keep these getters explicit.
 */
public interface RfiMeasurementProjection {
    Long getRfiId();
    String getMeasurementType();
    BigDecimal getLength();
    BigDecimal getBreadth();
    BigDecimal getHeight();
    BigDecimal getNoOfItems();
    BigDecimal getWeight();
    String getUnits();
    BigDecimal getTotalQty();
    String getActivityName();
}
