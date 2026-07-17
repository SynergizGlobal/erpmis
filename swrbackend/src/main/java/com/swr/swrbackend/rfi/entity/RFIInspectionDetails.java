package com.swr.swrbackend.rfi.entity;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus;
import com.swr.swrbackend.rfi.dto.InspectionStatus;
import com.swr.swrbackend.rfi.dto.TestType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "rfi_inspection_details")
@Data
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = "rfi")
public class RFIInspectionDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "rfi_id_fk", referencedColumnName = "id")
    @JsonBackReference
    private RFI rfi;

    @Column(name = "inspection_date")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dateOfInspection;

    @Column(name = "time_of_inspection")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime timeOfInspection;

    private String location;

    private String chainage;

    @Column(name = "selfie_path")
    private String selfiePath;

    @Column(name = "site_image", length = 10000)
    private String siteImage;

    @Enumerated(EnumType.STRING)
    @Column(name = "inspection_status", columnDefinition = "VARCHAR(20)")
    private InspectionStatus inspectionStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "test_insite_lab", nullable = true)
    private TestType testInsiteLab;

    @Column(name = "test_site_documents")
    private String testSiteDocuments;

    @Column(name = "uploaded_by")
    private String uploadedBy;

    @Column(name = "ae_remarks", length = 1000)
    private String engineerRemarks;

    @Column(name = "work_status")
    private InspectionWorkFlowStatus workStatus;

    @Column(name = "post_test_type")
    private String postTestType;

    @Column(name = "post_test_report_path")
    private String postTestReportPath;

    @Column(name = "description_enclosure", length = 2000)
    private String descriptionEnclosure;

    @Column(name = "supporting_documents", columnDefinition = "TEXT")
    private String supportingDocuments;

    @Column(name = "documents_description", length = 200)
    private String documentsDescription;

    @Column(name = "submitted_by")
    private String submittedBy;

    @Column(name = "rectify_message", length = 500)
    private String rectifyMessage;
}