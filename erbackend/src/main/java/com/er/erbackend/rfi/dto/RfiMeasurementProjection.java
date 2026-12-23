
package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;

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

    String getComponent();

    String getElement();

    String getActivityName();
}
