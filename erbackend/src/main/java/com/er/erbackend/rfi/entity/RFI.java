package com.er.erbackend.rfi.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.List;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.er.erbackend.rfi.constants.ESignStatus;
import com.er.erbackend.rfi.constants.EnumRfiStatus;
import com.er.erbackend.rfi.constants.RfiCategory;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "rfi_data")
@Data
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = {"inspectionDetails", "rfiValidations"})
public class RFI {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id")
	private Long id;
	private String rfi_Id;
	@Column(name = "project_name")
	private String project;
	@Column(name = "work_short_name")
	private String work;
	@Column(name = "contract_short_name")
	private String contract;

	@Column(name = "structure_type")
	private String structureType;

	private String structure;
	private String component;
	private String element;
	private String activity;
	@Column(name = "p6activity_id")
	private String p6ActivityId;
	@Column(name = "pmis_calc_fk")
	private String pmisCalcFk;
	
	@Column(name = "reason_for_delete")
	private String reasonForDelete;
	
	@Column(name = "item")
	private Integer item;
	
	@Column(name = "material", length = 1000)
	private String material;
	
	@Column(name = "inspection_type")
	private Integer inspectionType;
	
	
	@Column(name = "batch_lot_no")
	private String batchLotNo;	


	@Column(name = "rfi_description", length = 1000)
	private String rfiDescription;

	private String action;

	@Column(name = "type_of_rfi")
	private String typeOfRFI;

	@Column(name = "name_of_representative")
	private String nameOfRepresentative;
	
	@Column(name = "user_id_of_representative")
	private String userIdOfRepresentative;

	@Column(length = 1000)
	private String enclosures;

	private String location;

	@Column(length = 1000)
	private String description;

	@Column(name = "time_of_inspection")
	@JsonFormat(pattern = "HH:mm")
	private LocalTime timeOfInspection;

	@Column(name = "date_of_submission")
	@JsonFormat(pattern = "yyyy-MM-dd")
	private LocalDate dateOfSubmission;

	@Column(name = "date_of_inspection")
	@JsonFormat(pattern = "yyyy-MM-dd")
	private LocalDate dateOfInspection;
	@Column(name = "created_at", updatable = false)
	@Temporal(TemporalType.TIMESTAMP)
	@CreationTimestamp
	private Date createdAt;

	@Column(name = "updated_at")
	@Temporal(TemporalType.TIMESTAMP)
	@UpdateTimestamp
	private Date updatedAt;

	@Column(name = "created_by")
	private String createdBy;
	
	@Column(name = "created_by_user_id")
	private String createdByUserId;

	@Column(name ="email_user ")
	private String emailUser;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "e_sign_status",length = 30)
	private ESignStatus eStatus;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "status", nullable = false)
	private EnumRfiStatus status;
	
	@Column(name = "assigned_person_client")
	private String assignedPersonClient;
	
	@Column(name = "client_department")
	private String clientDepartment;
    private String txn_id;
    @Column(name = "e_signed_file_path")
    private String eSignedFilePath;

	
    @Column(name = "assigned_person_contractor")
    private String assignedPersonContractor;
    
    @Column(name = "assigned_person_userid")
    private String assignedPersonUserId;
    
    @Column(name="contract_id")
    private String contractId;
    
    @Column(name = "project_id")
    private String projectId;

    @Column(name = "structure_id")
    private Integer structureId;
    
    @Column(name = "dy_hod_user_id")
    private String dyHodUserId;
    
    @Column(name = "chainage_from")
    private String chainageFrom;

    @Column(name = "chainage_to")
    private String chainageTo;

    @Column(name = "layer")
    private String layer;
    
    @Column(name = "material_code", length = 40)
    private String materialCode;

    @Column(name = "test_id", length = 500)
    private String testIds;

    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<WorksRfiActivity> worksRfiActivities = new ArrayList<>();
    
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "rfi_category")
    private RfiCategory rfiCategory;


    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<RfiValidation> rfiValidations;  
    
    
    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<MaterialsRfi> materialsRfiList = new ArrayList<>();    

	@OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
	@JsonManagedReference
	private List<RFIInspectionDetails> inspectionDetails = new ArrayList<>();
	
    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<RFIChecklistItem> checklistItems = new ArrayList<>();
 
    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<RFIEnclosure> enclosure = new ArrayList<>();
    
    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<Measurements> measurements;
    
    
    @Column(name = "contractor_submitted_date")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate contractor_submitted_date;
    
    @Column(name = "engineer_submitted_date")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate engineer_submitted_date;
    
    @Column(name = "contractor_esign_done")
    private Boolean contractorEsignDone = false;

    @Column(name = "engineer_esign_done")
    private Boolean engineerEsignDone = false;
    
    
    @Column(name = "rfi_required")
    private String rfiRequired;

    @Column(name = "boq_item")
    private String boqItem;
    
    
    
    @Column(name = "contractor_submitted_on")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime contractorSubmittedOn;

    @Column(name = "engineer_submitted_on")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime engineerSubmittedOn;
    
    
    @Column(name = "inspection_mode")
    private String inspectionMode;
    
    
    
    @Column(name = "fdd_test_pit_nos", length = 255)
    private String fddTestPitNos;

    @Column(name = "field_compaction_percentage", precision = 5, scale = 2)
    private BigDecimal fieldCompactionPercentage;

    @Column(name = "manpower_deployment", columnDefinition = "TEXT")
    private String manpowerDeployment;

    @Column(name = "mp_deployment_details", columnDefinition = "TEXT")
    private String mpDeploymentDetails;
    
    

    
    public List<String> getEnclosuresList() {
        return (enclosures != null && !enclosures.isEmpty())
                ? Arrays.asList(enclosures.split(","))
                : new ArrayList<>();
    }

    public void setEnclosuresList(List<String> enclosuresList) {
        this.enclosures = (enclosuresList != null && !enclosuresList.isEmpty())
                ? String.join(",", enclosuresList)
                : null;
    }

    public List<String> getActivityList() {
        return (activity != null && !activity.isEmpty())
                ? Arrays.asList(activity.split(","))
                : new ArrayList<>();
    }

    public void setActivityList(List<String> activityList) {
        this.activity = (activityList != null && !activityList.isEmpty())
                ? String.join(",", activityList)
                : null;
    }

    public List<String> getRfiDescriptionList() {
        return (rfiDescription != null && !rfiDescription.isEmpty())
                ? Arrays.asList(rfiDescription.split(","))
                : new ArrayList<>();
    }

    public void setRfiDescriptionList(List<String> rfiDescriptionList) {
        this.rfiDescription = (rfiDescriptionList != null && !rfiDescriptionList.isEmpty())
                ? String.join(",", rfiDescriptionList)
                : null;
    }
    
    
    public void setMaterial(List<String> materialIds) {
        this.material = (materialIds != null && !materialIds.isEmpty())
                ? String.join(",", materialIds)
                : null;
    }
    
    @Column(name = "closed_date")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate closedDate;

    @Column(name = "is_deleted")
    private Boolean isDeleted = false;
    @Column(name = "deleted_at")
    private LocalDate deletedAt;
    
    @OneToMany(mappedBy = "rfi", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<RfiAttachments> attachments = new ArrayList<>();
    
    @Column(name = "is_under_engg_rectification", nullable = false)
    private Boolean isUnderEnggRectification = false;
    
    @Column(name = "is_reopened", nullable = false)
    private Boolean isReopened = false;
    
    @Column(name = "reopened_by", length = 100)
    private String reopenedBy;

    @Column(name = "reopen_reason", columnDefinition = "TEXT")
    private String reopenReason;


}