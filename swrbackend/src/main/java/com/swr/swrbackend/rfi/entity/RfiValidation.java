package com.swr.swrbackend.rfi.entity;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.swr.swrbackend.rfi.constants.EnumValidation;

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
	
	@Column(name = "validated_by_user_id")
	private String validatedByUserId;
	
	@Column(name = "validated_by_user_name")
	private String validatedByUserName;
	
	@Column(name = "validated_on", columnDefinition = "TIMESTAMP")
	private LocalDateTime validatedOn;
}
