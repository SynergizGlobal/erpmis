package com.er.erbackend.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "boq_item")
@Getter
@Setter
@NoArgsConstructor
public class BoqItem {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "project_id", nullable = false)
	private Long projectId;

	@Column(name = "contract_id", nullable = false)
	private Long contractId;

	@Column(name = "contract_document_id", nullable = false)
	private Long contractDocumentId;

	@Column(name = "document_type_id", nullable = false)
	private Long documentTypeId;

	@Column(name = "boq_item", columnDefinition = "TEXT")
	private String boqItem;

	@Column(name = "schedule_weight", precision = 18, scale = 4)
	private BigDecimal scheduleWeight;

	@Column(name = "department", length = 150)
	private String department;

	@Column(name = "dept_weight", precision = 18, scale = 4)
	private BigDecimal deptWeight;

	@Column(name = "item_category", length = 150)
	private String itemCategory;

	@Column(name = "item_category_applicable", length = 255)
	private String itemCategoryApplicable;

	@Column(name = "item_sub_category", length = 150)
	private String itemSubCategory;

	@Column(name = "item_weight", precision = 18, scale = 4)
	private BigDecimal itemWeight;

	@Column(name = "payment_stage", length = 150)
	private String paymentStage;

	@Column(name = "payment_stage_weight", precision = 18, scale = 4)
	private BigDecimal paymentStageWeight;

	@Column(name = "payment_basis", length = 150)
	private String paymentBasis;

	@Column(name = "measurement_unit", length = 50)
	private String measurementUnit;

	@Column(name = "total_weight", precision = 18, scale = 4)
	private BigDecimal totalWeight;

	@Column(name = "remarks", columnDefinition = "TEXT")
	private String remarks;

	@Column(name = "is_active", nullable = false)
	private Boolean isActive = true;

	@Column(name = "created_by", length = 100)
	private String createdBy;

	@Column(name = "created_on", nullable = false)
	private LocalDateTime createdOn;

	@Column(name = "modified_by", length = 100)
	private String modifiedBy;

	@Column(name = "modified_on")
	private LocalDateTime modifiedOn;

	@PrePersist
	protected void onCreate() {
		if (createdOn == null) {
			createdOn = LocalDateTime.now();
		}

		if (isActive == null) {
			isActive = true;
		}
	}
}
