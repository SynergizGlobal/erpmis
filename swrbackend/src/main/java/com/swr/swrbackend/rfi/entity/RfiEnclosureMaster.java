package com.swr.swrbackend.rfi.entity;

import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.swr.swrbackend.rfi.constants.RfiCategory;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Data
@Table(name = "rfi_enclosure_master")
public class RfiEnclosureMaster {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name= "encloser_name",nullable = false)
    private String encloserName;
    
    @Column(name= "check_list_title")
    private String checkListTitle;

    private String action;
    
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "rfi_category")
    private RfiCategory rfiCategory;
	
	
	@OneToMany(mappedBy = "enclosureMasters")
    @JsonIgnore
    private List<ChecklistDescription> checklistDescriptions;

}
