package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class RfiReportDTO {

    private String project;
    private String consultant;
    private String contract;
    private String rfiCategory;
    private String contractor;
    private String contractId;
    private String rfiId;
    private String rfiStatus;

    private String conInspectedOn;
    private String enggInspectedOn;

    private String location;
    private String proposedInspectionDate;
    private String proposedInspectionTime;

    private String rfiDescription;
    private String enclosures;
    
    private String materialTestNames;
    private String material;
    
    private String rfiRequired;
    private String billItem;
    
    private String conInspRemarks;
    
    private String enggInspRemarks;
    
    private Boolean isRfiReOpened;
    
    private String engineerAuthority;
    

	// Only for Structure Type is Earth work orBlanketing then getting these info
	// from the user.
	private String fddTestPitNos;
	private BigDecimal fieldCompactionPercentage;
	private String manpowerDeployment;
	private String mpDeploymentDetails;

    private String contractorRepresentative;
    private String clientRepresentative;

    private String descriptionByContractor;

    private String validationStatus;
    private String remarks;
    private String validationComments;

    private String selfieClient;
    private String selfieContractor;

    private String imagesUploadedByClient;
    private String imagesUploadedByContractor;
    

    private String testType;
    private String testStatus;
    private String testSiteDocumentsContractor;
    private String testResultContractor;
    private String testResultEngineer;

    private String conSupportFilePaths;
    private String enggSupportFilePaths;
    
    private String clearActualsRejectedReason;
    
	private String clearActualsRejectedUserName;
	
	private String reopenedBy;
	
	private String reopenedReason;

    private String attachmentData;

    private List<AttachmentFileDTO> attachments;

    /*
     * Constructor order MUST match the native query SELECT order.
     */
    public RfiReportDTO(
            String project,
            String consultant,
            String contract,
            String rfiCategory,
            String contractor,
            String contractId,
            String rfiId,
            String rfiStatus,
            String conInspectedOn,
            String enggInspectedOn,
            String location,
            String proposedInspectionDate,
            String proposedInspectionTime,
            String rfiDescription,
            String enclosures,
            String materialTestNames,
            String material,
            String rfiRequired,
            String billItem,
            String conInspRemarks,
            String enggInspRemarks,
            Boolean isRfiReOpened,
            String engineerAuthority,
        	String fddTestPitNos,
        	BigDecimal fieldCompactionPercentage,
        	String manpowerDeployment,
        	String mpDeploymentDetails,
            String contractorRepresentative,
            String clientRepresentative,
            String descriptionByContractor,
            String validationStatus,
            String remarks,
            String validationComments,
            String selfieClient,
            String selfieContractor,
            String imagesUploadedByClient,
            String imagesUploadedByContractor,
            String testType,
            String testStatus,
            String testSiteDocumentsContractor,
            String testResultContractor,
            String testResultEngineer,
            String conSupportFilePaths,
            String enggSupportFilePaths,
			String clearActualsRejectedReason, 
			String clearActualsRejectedUserName, 
			String reopenedBy,
			String reopenedReason,
            String attachmentData
    ) {
        this.project = project;
        this.consultant = consultant;
        this.contract = contract;
        this.rfiCategory = rfiCategory;
        this.contractor = contractor;
        this.contractId = contractId;
        this.rfiId = rfiId;
        this.rfiStatus = rfiStatus;

        this.conInspectedOn = conInspectedOn;
        this.enggInspectedOn = enggInspectedOn;

        this.location = location;
        this.proposedInspectionDate = proposedInspectionDate;
        this.proposedInspectionTime = proposedInspectionTime;

        this.rfiDescription = rfiDescription;
        this.enclosures = enclosures;

        this.materialTestNames = materialTestNames;
        this.material = material;
        
        this.rfiRequired = rfiRequired;
        this.billItem = billItem;
        
        this.conInspRemarks= conInspRemarks;
        
        this.enggInspRemarks = enggInspRemarks;
        
        this.isRfiReOpened = isRfiReOpened;
        
        this.engineerAuthority = engineerAuthority;
        
        this.fddTestPitNos = fddTestPitNos;
        this.fieldCompactionPercentage = fieldCompactionPercentage;
        this.manpowerDeployment = manpowerDeployment;
        this.mpDeploymentDetails = mpDeploymentDetails;
        
        this.contractorRepresentative = contractorRepresentative;
        this.clientRepresentative = clientRepresentative;

        this.descriptionByContractor = descriptionByContractor;

        this.validationStatus = validationStatus;
        this.remarks = remarks;
        this.validationComments = validationComments;

        this.selfieClient = selfieClient;
        this.selfieContractor = selfieContractor;

        this.imagesUploadedByClient = imagesUploadedByClient;
        this.imagesUploadedByContractor = imagesUploadedByContractor;
        this.testType = testType;
        this.testStatus = testStatus;
        this.testSiteDocumentsContractor = testSiteDocumentsContractor;
        this.testResultContractor = testResultContractor;
        this.testResultEngineer = testResultEngineer;

        this.conSupportFilePaths = conSupportFilePaths;
        this.enggSupportFilePaths = enggSupportFilePaths;
        
        this.clearActualsRejectedReason = clearActualsRejectedReason;
        
        this.clearActualsRejectedUserName =clearActualsRejectedUserName;
        
		this.reopenedBy =reopenedBy;
		
		this.reopenedReason =reopenedReason;
 
        this.attachmentData = attachmentData;
    }
    
}