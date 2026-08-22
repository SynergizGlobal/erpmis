package com.swr.swrbackend.rfi.entity;


import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.ToString;

@Entity
@Table(name = "rfi_checklist_item")
@Data
public class RFIChecklistItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "rfi_id_fk", referencedColumnName = "id")
    @JsonBackReference
    @ToString.Exclude
    private RFI rfi;
    
    
     @Column(name = "grade_of_concrete")
     private String gradeOfConcrete;

     @Column(name = "con_status")
     private String contractorStatus;
     
     @Column(name="ae_status")
     private String engineerStatus;


     @Column(name = "contractor_remark")
     private String contractorRemark;

     @Column(name = "ae_remark")
     private String aeRemark;
     
     
     @Column(name="enclosure_name")
     private String enclosureName;
     
     @Column(name="rfi_description")
     private String rfiDescription;
     
     @Column(name = "enclosure_id_fk")
     private String enclosureIdFk;

     @Column(name = "rfi_description_id_fk")
     private String rfiDescriptionIdFk;
     
     @Column(name="uploaded_by")
     private String uploadedby;

     
     @ManyToOne(fetch = FetchType.LAZY)
     @JoinColumn(name="chk_des_id", referencedColumnName = "id")
     @ToString.Exclude
     @JsonIgnore
     private ChecklistDescription checklistDescription;


}