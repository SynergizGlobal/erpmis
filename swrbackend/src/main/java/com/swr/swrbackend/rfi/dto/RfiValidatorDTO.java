package com.swr.swrbackend.rfi.dto;

public class RfiValidatorDTO {

    private String userId;
    private String userName;
    private String validateType;

    public RfiValidatorDTO() {
    }

    public RfiValidatorDTO(
            String userId,
            String userName,
            String validateType) {
        this.userId = userId;
        this.userName = userName;
        this.validateType = validateType;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public String getValidateType() {
        return validateType;
    }

    public void setValidateType(String validateType) {
        this.validateType = validateType;
    }
}