package com.er.erbackend.DTO;

import java.lang.reflect.Field;
import java.util.List;
import java.util.Map;

import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.annotation.JsonIgnore;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Setter
public class LandAcquisitionProcess {

    private String lapId; // DAO expects/get/set String laId (generated key)
    private String projectId;
    private String projectName;
    private String workId;
    private String status;
    private String laFileType;
    
    private String project_id,project_id_fk,project_name;
    
	private Double  totalAreaRequired;
    private Double  totalAreaAcquired;
    private Double  totalLengthRequired;
    private Double  totalLengthAcquired;
    private Boolean hasPrivate;
    private Boolean hasGovt;
    private Boolean hasForest;
    private String  acquisitionStatus;
    

    // Declaration of railway project
    private String submissionOfProposalToGM;
    private String approvalOfGM;
    private String draftLetterToConForApprovalRP;
    private String dateOfApprovalOfConstructionRP;
    private String dateOfUploadingOfGazetteNotificationRP;
    private String publicationInGazetteRP;

    // Nomination of competent authority
    private String dateOfProposalToDCForNomination;
    private String dateOfNominationOfCompetentAuthority;
    private String draftLetterToConForApprovalCA;
    private String dateOfApprovalOfConstructionCA;
    private String dateOfUploadingOfGazetteNotificationCA;
    private String publicationInGazetteCA;
    private Long id;

    private List<PrivateLand> privateLands;
    private List<GovernmentLand> governmentLands;
    private List<ForestLand> forestLands;
    private List<String> deletedSections;

    
    private String modifiedDate;
    
    @JsonIgnore
    private Map<String, MultipartFile> uploadFiles;
}
