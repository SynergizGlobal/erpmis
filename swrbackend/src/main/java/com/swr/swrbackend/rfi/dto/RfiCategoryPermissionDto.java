package com.swr.swrbackend.rfi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class RfiCategoryPermissionDto {

    private boolean canCreate;

    private boolean canInspect;

    private boolean canVerify;

    private boolean canValidate;

    private boolean canView;
}