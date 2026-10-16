package com.swr.swrbackend.DTO;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RfiPermissionDTO {
    private Integer permissionId;
    private String userId;
    private String moduleName;
    private String permissionType; // "material" | "work" | "quality"
    private String contractId;
    private boolean canCreate;
    private boolean canInspect;
    private boolean canVerify;
    private boolean canValidate;
    private String validateType;
    private boolean canView;

    // getters/setters - needed for JdbcTemplate's BeanPropertyRowMapper
    // to populate this class by matching column names to property names
    public Integer getPermissionId() { return permissionId; }
    public void setPermissionId(Integer permissionId) { this.permissionId = permissionId; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getModuleName() { return moduleName; }
    public void setModuleName(String moduleName) { this.moduleName = moduleName; }

    public String getPermissionType() { return permissionType; }
    public void setPermissionType(String permissionType) { this.permissionType = permissionType; }

    public String getContractId() { return contractId; }
    public void setContractId(String contractId) { this.contractId = contractId; }

    public boolean isCanCreate() { return canCreate; }
    public void setCanCreate(boolean canCreate) { this.canCreate = canCreate; }

    public boolean isCanInspect() { return canInspect; }
    public void setCanInspect(boolean canInspect) { this.canInspect = canInspect; }

    public boolean isCanVerify() { return canVerify; }
    public void setCanVerify(boolean canVerify) { this.canVerify = canVerify; }

    public boolean isCanValidate() { return canValidate; }
    public void setCanValidate(boolean canValidate) { this.canValidate = canValidate; }
    
    public String getValidateType() { return validateType; }
    public void setValidateType(String validateType) { this.validateType = validateType; }

    public boolean isCanView() { return canView; }
    public void setCanView(boolean canView) { this.canView = canView; }
}
