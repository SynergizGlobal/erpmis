package com.er.erbackend.rfi.entity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.er.erbackend.rfi.constants.EnumValidation;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Data
@AllArgsConstructor
@NoArgsConstructor
@ToString(exclude = "rfi")
@Table(name = "rfi_validation")
public class RfiValidation {

	@Id
	@Column(name = "id")
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne
	@JsonBackReference
	@JoinColumn(name = "rfi_id_fk", referencedColumnName = "id")
	private RFI rfi;

	@Column(name = "sent_for_validation_at", columnDefinition = "TIMESTAMP")
	private LocalDateTime sentForValidationAt;

	@Column(name = "remarks", nullable = true)
	private String Remarks;

	@Enumerated(EnumType.STRING)
	@Column(name = "action")
	private EnumValidation enumValidation;

	@Column(name = "comment", length = 500)
	private String comment;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "validation_authority")
	private EnumValidation validationAuthority;
	
	
	@Column(name = "sent_by_user_id", length = 100)
	private String sentByUserId;
	
	
	@Column(name = "sent_to_user_id", length = 100)
	private String sentToUserId;

	@Column(name = "sent_to_user_name", length = 255)
	private String sentToUserName;

	@Column(name = "validation_type", length = 50)
	private String validationType;

	@Column(name = "is_validation_completed", nullable = false)
	private Boolean isValidationCompleted = false;
	
	
	
	@Column(name = "validated_by_user_id")
	private String validatedByUserId;
	
	@Column(name = "validated_by_user_name")
	private String validatedByUserName;
	
	@Column(name = "validated_on", columnDefinition = "TIMESTAMP")
	private LocalDateTime validatedOn;
	
	@OneToMany(mappedBy = "rfiValidation",
	           cascade = CascadeType.ALL,
	           orphanRemoval = true)
	@JsonManagedReference
	private List<ValidationSiteImages> validationSiteImages = new ArrayList<>();

	@OneToMany(mappedBy = "rfiValidation",
	           cascade = CascadeType.ALL,
	           orphanRemoval = true)
	@JsonManagedReference
	private List<ValidationFileUploads> validationFileUploads = new ArrayList<>();
}
