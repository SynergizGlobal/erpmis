package com.er.erbackend.DTO;

/** JSON body for creating a survey. surveyDate is yyyy-MM-dd. */
public class DroneSurveyRequest {

    private String projectId;
    private String location;
    private String surveyDate;
    private String surveyType;
    private String remarks;

    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getSurveyDate() { return surveyDate; }
    public void setSurveyDate(String surveyDate) { this.surveyDate = surveyDate; }

    public String getSurveyType() { return surveyType; }
    public void setSurveyType(String surveyType) { this.surveyType = surveyType; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
}
