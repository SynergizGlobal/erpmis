package com.swr.swrbackend.DTO;

public class UserProjectCount {

    private String userId;
    private String userName;
    private String designation;
    private String userTypeFk;
    private String reportingToIdSrfk;
    private int projectCount;

    private String projectId;
    private String projectName;
    private Integer projectTypeId;
    private String projectTypeName;

    public UserProjectCount() {
    }

    public UserProjectCount(String userId,
                            String userName,
                            String designation,
                            String userTypeFk,
                            String reportingToIdSrfk,
                            int projectCount,
                            String projectId,
                            String projectName,
                            Integer projectTypeId,
                            String projectTypeName) {
        this.userId = userId;
        this.userName = userName;
        this.designation = designation;
        this.userTypeFk = userTypeFk;
        this.reportingToIdSrfk = reportingToIdSrfk;
        this.projectCount = projectCount;
        this.projectId = projectId;
        this.projectName = projectName;
        this.projectTypeId = projectTypeId;
        this.projectTypeName = projectTypeName;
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

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getUserTypeFk() {
        return userTypeFk;
    }

    public void setUserTypeFk(String userTypeFk) {
        this.userTypeFk = userTypeFk;
    }

    public String getReportingToIdSrfk() {
        return reportingToIdSrfk;
    }

    public void setReportingToIdSrfk(String reportingToIdSrfk) {
        this.reportingToIdSrfk = reportingToIdSrfk;
    }

    public int getProjectCount() {
        return projectCount;
    }

    public void setProjectCount(int projectCount) {
        this.projectCount = projectCount;
    }

    public String getProjectId() {
        return projectId;
    }

    public void setProjectId(String string) {
        this.projectId = projectId;
    }

    public String getProjectName() {
        return projectName;
    }

    public void setProjectName(String projectName) {
        this.projectName = projectName;
    }

    public Integer getProjectTypeId() {
        return projectTypeId;
    }

    public void setProjectTypeId(Integer projectTypeId) {
        this.projectTypeId = projectTypeId;
    }

    public String getProjectTypeName() {
        return projectTypeName;
    }

    public void setProjectTypeName(String projectTypeName) {
        this.projectTypeName = projectTypeName;
    }
}