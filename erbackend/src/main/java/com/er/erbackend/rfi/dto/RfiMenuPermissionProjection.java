package com.er.erbackend.rfi.dto;

public interface RfiMenuPermissionProjection {

    String getPermissionType();

    Boolean getCanCreate();

    Boolean getCanInspect();

    Boolean getCanVerify();

    Boolean getCanValidate();

    Boolean getCanView();
}