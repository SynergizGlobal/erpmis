package com.er.erbackend.rfi.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class RfiDetailsLogDTO {

	private String project;
	private String contract;
	private String contractId;

	private String materialTestNames;
	private String material;

	private String structureType;
	private String structure;
	private String component;
	private String element;
	private String activity;

	private String rfiDescription;
	private String action;
	private String rfiCategory;
	private String typeOfRfi;

	private String contractorRepresentative;
	private String contractor;
	private String enclosures;

	private String rfiId;
	private String rfiStatus;
	private String descriptionByContractor;

	private String dateOfCreation;
	private String conInspDate;
	private String proposedDateOfInspection;
	private String enggInspDate;
	private String proposedInspectionTime;
	private String conInspTime;

	private String dyHodUserId;
	private String clientRepresentative;
	private String clientDepartment;

	private String conLocation;
	private String clientLocation;

	private String chainageFrom;
	private String chainageTo;
	private String layer;
	private String chainage;
	
	private String rfiRequired;
	private String billItem;

	private String validationStatus;
	private String remarks;
	private String validationComments;

	private String selfieClient;
	private String selfieContractor;

	private String imagesUploadedByClient;
	private String imagesUploadedByContractor;

	private String typeOfTest;
	private String testStatus;
	private String engineerRemarks;

	private String testSiteDocumentsContractor;
	private String testResultContractor;
	
	private String testResultEngineer;

	private String dyHodUserName;

	private String conSupportFilePaths;
	private String enggSupportFilePaths;
	
	private String rfiRaisedByName;
    
	private String inspectedByName;
    
	private String verifiedByName;
	
	private String engineerAuthority;
	
	private String conInspComment;
	
	private String enggInspComment;
	
	private Boolean isRfiReOpened;
	
	private String clearActualsRejectedReason;
	
	private String clearActualsRejectedUserName;
	
	private String reopenedBy;
	
	private String reopenedReason;



	private String attachmentData;

	// Only for Structure Type is Earth work orBlanketing then getting these info
	// from the user.
	private String fddTestPitNos;
	private BigDecimal fieldCompactionPercentage;
	private String manpowerDeployment;
	private String mpDeploymentDetails;

	private List<AttachmentFileDTO> attachments;

	public RfiDetailsLogDTO(

			String project, String contract, String contractId,

			String materialTestNames, String material,

			String structureType, String structure, String component, String element, String activity,

			String rfiDescription, String action, String rfiCategory, String typeOfRfi,

			String contractorRepresentative, String contractor, String enclosures,

			String rfiId, String rfiStatus, String descriptionByContractor,

			String dateOfCreation, String conInspDate, String proposedDateOfInspection, String enggInspDate,
			String proposedInspectionTime, String conInspTime,

			String dyHodUserId, String clientRepresentative, String clientDepartment,

			String conLocation, String clientLocation,

			String chainageFrom, String chainageTo, String layer, String chainage, String rfiRequired, String billItem,

			String fddTestPitNos, BigDecimal fieldCompactionPercentage, String manpowerDeployment,
			String mpDeploymentDetails,

			String validationStatus, String remarks, String validationComments,

			String selfieClient, String selfieContractor,

			String imagesUploadedByClient, String imagesUploadedByContractor,

			String typeOfTest, String testStatus, String engineerRemarks,

			String testSiteDocumentsContractor, String testResultContractor, String testResultEngineer,

			String dyHodUserName,

			String conSupportFilePaths, String enggSupportFilePaths, String rfiRaisedByName, String inspectedByName,
			String verifiedByName, String engineerAuthority,

			String conInspComment,

			String enggInspComment, Boolean isRfiReOpened,String clearActualsRejectedReason, String clearActualsRejectedUserName,String reopenedBy,
			
			String reopenedReason,String attachmentData) {

		this.project = project;
		this.contract = contract;
		this.contractId = contractId;

		this.materialTestNames = materialTestNames;
		this.material = material;

		this.structureType = structureType;
		this.structure = structure;
		this.component = component;
		this.element = element;
		this.activity = activity;

		this.rfiDescription = rfiDescription;
		this.action = action;
		this.rfiCategory = rfiCategory;
		this.typeOfRfi = typeOfRfi;

		this.contractorRepresentative = contractorRepresentative;
		this.contractor = contractor;
		this.enclosures = enclosures;

		this.rfiId = rfiId;
		this.rfiStatus = rfiStatus;
		this.descriptionByContractor = descriptionByContractor;

		this.dateOfCreation = dateOfCreation;
		this.conInspDate = conInspDate;
		this.proposedDateOfInspection = proposedDateOfInspection;
		this.enggInspDate = enggInspDate;
		this.proposedInspectionTime = proposedInspectionTime;
		this.conInspTime = conInspTime;

		this.dyHodUserId = dyHodUserId;
		this.clientRepresentative = clientRepresentative;
		this.clientDepartment = clientDepartment;

		this.conLocation = conLocation;
		this.clientLocation = clientLocation;

		this.chainageFrom = chainageFrom;
		this.chainageTo = chainageTo;
		this.layer = layer;
		this.chainage = chainage;
		
		this.rfiRequired= rfiRequired ;
		this.billItem = billItem;

		this.fddTestPitNos = fddTestPitNos;
		this.fieldCompactionPercentage = fieldCompactionPercentage;
		this.manpowerDeployment = manpowerDeployment;
		this.mpDeploymentDetails = mpDeploymentDetails;

		this.validationStatus = validationStatus;
		this.remarks = remarks;
		this.validationComments = validationComments;

		this.selfieClient = selfieClient;
		this.selfieContractor = selfieContractor;

		this.imagesUploadedByClient = imagesUploadedByClient;
		this.imagesUploadedByContractor = imagesUploadedByContractor;

		this.typeOfTest = typeOfTest;
		this.testStatus = testStatus;
		this.engineerRemarks = engineerRemarks;

		this.testSiteDocumentsContractor = testSiteDocumentsContractor;
		this.testResultContractor = testResultContractor;
		this.testResultEngineer = testResultEngineer;

		this.dyHodUserName = dyHodUserName;

		this.conSupportFilePaths = conSupportFilePaths;
		this.enggSupportFilePaths = enggSupportFilePaths;
		
		this.rfiRaisedByName = rfiRaisedByName;

		this.inspectedByName = inspectedByName;
		this.verifiedByName = verifiedByName;
		
		this.engineerAuthority= engineerAuthority;

		this.conInspComment = conInspComment;

		this.enggInspComment = enggInspComment;
		
		this.isRfiReOpened = isRfiReOpened;
		this.clearActualsRejectedReason = clearActualsRejectedReason;
		this.clearActualsRejectedUserName =clearActualsRejectedUserName;
		
		this.reopenedBy =reopenedBy;
		this.reopenedReason =reopenedReason;
		
		this.attachmentData = attachmentData;
	}
	
}