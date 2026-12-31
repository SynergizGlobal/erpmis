package com.er.erbackend.rfi.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.er.erbackend.rfi.constants.ESignStatus;
import com.er.erbackend.rfi.constants.EnumRfiStatus;
import com.er.erbackend.rfi.constants.RfiCategory;
import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.ContractInfoProjection;
import com.er.erbackend.rfi.dto.InspectionItemProjection;
import com.er.erbackend.rfi.dto.InspectionSubCategoryProjection;
import com.er.erbackend.rfi.dto.InspectionTypeProjection;
import com.er.erbackend.rfi.dto.ItemFilterDto;
import com.er.erbackend.rfi.dto.MaterialFilterDto;
import com.er.erbackend.rfi.dto.MaterialInspectionDetailsDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.QualitySafetyFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryPermissionDto;
import com.er.erbackend.rfi.dto.RfiDTO;
import com.er.erbackend.rfi.dto.RfiDetailsLogDTO;
import com.er.erbackend.rfi.dto.RfiListDTO;
import com.er.erbackend.rfi.dto.RfiListRfiCategoryBased;
import com.er.erbackend.rfi.dto.RfiLogDTO;
import com.er.erbackend.rfi.dto.RfiMeasurementProjection;
import com.er.erbackend.rfi.dto.RfiMenuPermissionProjection;
import com.er.erbackend.rfi.dto.RfiReportDTO;
import com.er.erbackend.rfi.dto.RfiStatusProjection;
import com.er.erbackend.rfi.dto.RfiSummaryProjection;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypeFilterDto;
import com.er.erbackend.rfi.dto.WorkInspectionDetailsDTO;
import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.dto.BillItemDTO;
import com.er.erbackend.rfi.dto.ComponentFilterDto;
import com.er.erbackend.rfi.dto.ElementFilterDto;

import jakarta.transaction.Transactional;

@Repository
public interface RFIRepository extends JpaRepository<RFI, Long> {
	
	
	// ===========================================================
	// GETTING RFI ACCESS IN user_permission table
	// ===========================================================
	
	@Query(value = """
		    SELECT
		        permission_type AS "permissionType",
		        can_create AS "canCreate",
		        can_inspect AS "canInspect",
		        can_verify AS "canVerify",
		        can_validate AS "canValidate",
		        can_view AS "canView"
		    FROM user_permissions
		    WHERE user_id = :userId
		      AND UPPER(TRIM(module_name)) = 'RFI'
		    """, nativeQuery = true)
		List<RfiMenuPermissionProjection> findRfiMenuPermissions(
		        @Param("userId") String userId);
	
	@Query(value = """
		    SELECT EXISTS (
		        SELECT 1
		        FROM user_permissions up
		        WHERE LOWER(TRIM(up.user_id)) = LOWER(TRIM(:userId))
		          AND UPPER(TRIM(up.module_name)) = 'RFI'
		          AND UPPER(TRIM(up.permission_type)) =
		              UPPER(TRIM(:rfiCategory))
		          AND up.can_create = TRUE
		    )
		    """, nativeQuery = true)
		boolean hasCreatePermissionForCategory(
		        @Param("userId") String userId,
		        @Param("rfiCategory") String rfiCategory
		);
	
	
	
	@Query(value = """
		    SELECT COALESCE(BOOL_OR(COALESCE(can_view, FALSE)), FALSE)
		    FROM user_permissions
		    WHERE user_id = :userId
		      AND UPPER(TRIM(module_name)) = 'RFI'
		      AND UPPER(TRIM(permission_type)) = UPPER(TRIM(:permissionType))
		    """, nativeQuery = true)
		Boolean isCategoryViewOnlyPermission(
		        @Param("userId") String userId,
		        @Param("permissionType") String permissionType
		);
	
	
	// ============================================================
	// GETTING ASSIGNED CONTRACT IDS: DATA ADMIN / HOD
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT ce.contract_id_fk
	    FROM contract_executive ce
	    WHERE ce.executive_user_id_fk = :userId
	      AND ce.contract_id_fk IS NOT NULL
	    """, nativeQuery = true)
	List<String> findAssignedContractIds(
	        @Param("userId") String userId);
	
	
	
	@Query(value = "SELECT * FROM rfi_data WHERE id = :id", nativeQuery = true)
	Optional<RFI> findById(Long id);

	@Query("SELECT r FROM RFI r WHERE r.rfi_Id = :rfiId")
	Optional<RFI> findByRfiId(@Param("rfiId") String rfiId);
	
	
			@Query(value = """
			         SELECT
		   r.inspection_mode AS inspectionMode,
		   r.id AS id,
		   r.rfi_id AS "rfi_Id",
		   p.project_name AS project,
		   c.contract_short_name AS contract,
		   cr.contractor_name AS contractorName,
           eu.contractor_name as authorityEngineer,		   
			it.item_name AS item,
		   material_data.sub_category AS materials,
		   r.structure_type AS "structureType",
		   s.structure AS structure,
		   COALESCE(component_data.component_names, r.component) AS component,
		   COALESCE(element_data.element_names, r.element) AS element,
		   r.rfi_required AS isRfiRequired,
		   r.boq_item AS billItem,
		   r.chainage_from as chainageFrom,
		   r.chainage_to as chainageTo,
		   r.layer as layer,
		   r.location AS location,
		   a.p6_activity_name AS activity,
		   rd.rfi_description AS "rfiDescription",
		   r.description AS description,
		   COALESCE(ico.chainage, ie.chainage) AS chainage,
		   
			r.fdd_test_pit_nos AS "fddTestPitNos",
			r.field_compaction_percentage AS "fieldCompactionPercentage",
			r.manpower_deployment AS "manpowerDeployment",
			r.mp_deployment_details AS "mpDeploymentDetails",
		
		   ico.location AS "conLocation",
		   ie.location AS "engineerLocation",
		
		   r.time_of_inspection AS "timeOfInspection",
		   r.date_of_inspection AS "dateOfInspection",
		   TO_CHAR(r.created_at, 'DD-MM-YYYY HH24:MI') AS "createdAt",
		
		   rep.user_name AS "nameOfRepresentative",
		   r.rfi_category AS "rfiCategory",		
		   ico.work_status AS "conWorkStatus",
		   ie.work_status AS "enggWorkStatus",
		
		   ico.site_image AS "conSiteImgs",
		   ie.site_image AS "enggSiteImgs",
		
		   ico.description_enclosure AS "conDescriptionEnclosure",
		   ie.description_enclosure AS "enggDescriptionEnclosure",
		
		   ico.supporting_documents AS "conSupDocs",
		   ie.supporting_documents AS "enggSupDocs",
		
		   ie.rectify_message AS "rectifyMessage",
		
		   ico.test_insite_lab AS "testInSiteOrLab",
		   ico.test_site_documents AS "testReport",
		
		   ie.inspection_status AS "inspectionStatus",
		   ie.ae_remarks AS "aeRemarks",
		
		   r.e_sign_status AS "eSignStatus",
		
		   ico.id AS "conInspectionId",
		   ie.id AS "enggInspectionId",
		   			TO_CHAR(
			    r.date_of_submission,
			    'DD-MM-YYYY HH24:MI'
			) AS contractorSubmittedOn
		
		FROM rfi_data r
		
		LEFT JOIN project p
		   ON r.project_id = p.project_id
		
		LEFT JOIN contract c
		   ON r.contract_id = c.contract_id
		
		LEFT JOIN contractor AS cr
		on c.contractor_id_fk = cr.contractor_id

		LEFT JOIN contractor eu
		   ON c.authority_engineer = eu.contractor_id
	
		LEFT JOIN structure s
		   ON r.structure_id = s.structure_id
		   
		   		    LEFT JOIN inspection_items it
		   ON r.item = it.item_id
		   
		   LEFT JOIN LATERAL (
		   SELECT
		       STRING_AGG(
		           iscat.sub_category,
		           ', '
		           ORDER BY iscat.insp_sub_category_id
		       ) AS sub_category
		   FROM inspection_sub_category iscat
		   WHERE iscat.insp_sub_category_id = ANY(
		       string_to_array(
		           replace(
		               COALESCE(r.material, ''),
		               ' ',
		               ''
		           ),
		           ','
		       )::BIGINT[]
		   )
		) material_data
		   ON TRUE
		   
			LEFT JOIN LATERAL (
			    SELECT
			        STRING_AGG(
			            DISTINCT pa.component,
			            ', ' ORDER BY pa.component
			        ) AS component_names
			    FROM p6_activities pa
			    WHERE CAST(pa.p6_activity_id AS TEXT) = ANY(
			        string_to_array(
			            REPLACE(COALESCE(r.component, ''), ' ', ''),
			            ','
			        )
			    )
			) component_data ON TRUE
			
			-- saved element ids -> element names
			LEFT JOIN LATERAL (
			    SELECT
			        STRING_AGG(
			            DISTINCT pa.component_id,
			            ', ' ORDER BY pa.component_id
			        ) AS element_names
			    FROM p6_activities pa
			    WHERE CAST(pa.p6_activity_id AS TEXT) = ANY(
			        string_to_array(
			            REPLACE(COALESCE(r.element, ''), ' ', ''),
			            ','
			        )
			    )
			) element_data ON TRUE
		
		LEFT JOIN LATERAL (
		   SELECT
		       STRING_AGG(
		           a1.p6_activity_name,
		           ', ' ORDER BY a1.p6_activity_id
		       ) AS p6_activity_name
		   FROM p6_activities a1
		   WHERE a1.p6_activity_id::text = ANY(
		       string_to_array(
		           REPLACE(COALESCE(r.activity, ''), ' ', ''),
		           ','
		       )
		   )
		) a ON TRUE
		
		LEFT JOIN LATERAL (
		   SELECT
		       STRING_AGG(
		           rd1.rfi_description,
		           ', ' ORDER BY rd1.id
		       ) AS rfi_description
		   FROM rfi_description rd1
		   WHERE rd1.id::text = ANY(
		       string_to_array(
		           REPLACE(COALESCE(r.rfi_description, ''), ' ', ''),
		           ','
		       )
		   )
		) rd ON TRUE
		
		LEFT JOIN "user" rep
		   ON r.user_id_of_representative = rep.user_id
		
		LEFT JOIN LATERAL (
		   SELECT *
		   FROM rfi_inspection_details d
		   WHERE d.rfi_id_fk = r.id
		     AND d.uploaded_by = 'CON'
		   ORDER BY d.id DESC
		   LIMIT 1
		) ico ON TRUE
		
		LEFT JOIN LATERAL (
		   SELECT *
		   FROM rfi_inspection_details d
		   WHERE d.rfi_id_fk = r.id
		     AND d.uploaded_by = 'Engg'
		   ORDER BY d.id DESC
		   LIMIT 1
		) ie ON TRUE
		
		WHERE r.id = :id;
		""", nativeQuery = true)
		List<RfiDTO> findRfiDetailsNative(@Param("id") Long id);
	
	

	

	
	
	
	
	


	@Query(value = """
					SELECT
					    r.id AS id,
					    r.rfi_id AS rfi_Id,
					    r.project_name AS project,
					    r.structure AS structure,
					    r.element AS element,
					    r.activity AS activity,
					    r.created_by AS createdBy,
					    r.description AS rfiDescription,
					    r.assigned_person_client AS assignedPersonClient,
					    r.name_of_representative AS nameOfRepresentative,
					    TO_CHAR(r.date_of_submission, 'DD-MM-YYYY') AS dateOfSubmission,
					    TO_CHAR(r.date_of_inspection, 'DD-MM-YYYY') AS dateOfInspection,
					    TO_CHAR(r.time_of_inspection, 'HH24:MI') AS timeOfInspection,
					    TO_CHAR(
					        (ico.inspection_date + ico.time_of_inspection),
					        'DD-MM-YYYY HH24:MI'
					    ) AS contractorSubmittedOn,
					    ico.inspection_status AS inspectionStatus,
					    r.status AS status,
					    ic.test_insite_lab AS approvalStatus,
					    r.action AS action,
					    rv.action AS ValidationStatus,
					    m.measurement_type AS measurementType,
					    m.total_qty AS totalQty,
					    ico.site_image AS imgContractor,
					    ic.site_image AS imgClient,
					    ico.post_test_report_path AS testResCon,
					    ic.post_test_report_path AS testResEngg,
					    r.project_name AS projectName,
					    r.contract_short_name AS contractName
					FROM rfi_data r
					LEFT JOIN (
					    SELECT r1.rfi_id_fk,
					           r1.site_image,
					           r1.inspection_status,
					           r1.post_test_report_path,
					           r1.inspection_date,
					           r1.time_of_inspection
					    FROM rfi_inspection_details r1
					    WHERE r1.uploaded_by != 'Engg'
					      AND r1.id = (
					          SELECT MAX(r2.id)
					          FROM rfi_inspection_details r2
					          WHERE r2.rfi_id_fk = r1.rfi_id_fk
					            AND r2.uploaded_by != 'Engg'
					      )
					) AS ico ON r.id = ico.rfi_id_fk
					
					LEFT JOIN (
					    SELECT r3.rfi_id_fk,
					           r3.site_image,
					           r3.test_insite_lab,
					           r3.post_test_report_path
					    FROM rfi_inspection_details r3
					    WHERE r3.uploaded_by = 'Engg'
					      AND r3.id = (
					          SELECT MAX(r4.id)
					          FROM rfi_inspection_details r4
					          WHERE r4.rfi_id_fk = r3.rfi_id_fk
					            AND r4.uploaded_by = 'Engg'
					      )
					) AS ic ON r.id = ic.rfi_id_fk
					
					LEFT JOIN measurements m
					    ON r.id = m.rfi_id_fk
					
					LEFT JOIN (
					    SELECT rv1.*
					    FROM rfi_validation rv1
					    INNER JOIN (
					        SELECT
					            rfi_id_fk,
					            MAX(id) AS max_id
					        FROM rfi_validation
					        GROUP BY rfi_id_fk
					    ) latest
					        ON rv1.id = latest.max_id
					) rv
					    ON r.id = rv.rfi_id_fk
					
					WHERE r.created_by_user_id = :userId
					  AND (r.is_deleted = false OR r.is_deleted IS NULL)
					
					ORDER BY r.created_at DESC
		    """, nativeQuery = true)
		List<RfiListDTO> findByCreatedBy(@Param("userId") String userId);

	@Query(value = """
			SELECT
			    r.id as id,
			    r.rfi_id AS rfi_Id,
			    r.project_name AS project,
			    r.structure AS structure,
			    r.element AS element,
			    r.activity AS activity,
			    r.created_by as createdBy,
			    r.name_of_representative AS nameOfRepresentative,
			    r.assigned_person_client AS assignedPersonClient,
			    DATE_FORMAT(r.date_of_submission, '%d-%m-%y') AS dateOfSubmission,
			       DATE_FORMAT(r.date_of_inspection, '%d-%m-%y') AS dateOfInspection,
			    DATE_FORMAT(r.time_of_inspection, '%H:%i') AS timeOfInspection,
			    ico.inspection_status AS inspectionStatus,
			    r.status as status,
			    r.action as action,
			    m.measurement_type AS measurementType,
			    m.total_qty AS totalQty,
			    ico.site_image as imgContractor,
			    ic.site_image as imgClient,
			    ic.test_insite_lab as approvalStatus,
			    ic.post_test_report_path As testResCon,
			    ico.post_test_report_path As testResEngg
			FROM rfi_data r
			LEFT JOIN (
			    SELECT rfi_id_fk, site_image, inspection_status,post_test_report_path
			    FROM rfi_inspection_details
			    WHERE uploaded_by != 'Engg'
			) ico ON r.id = ico.rfi_id_fk
			LEFT JOIN (
			    SELECT rfi_id_fk, site_image,test_insite_lab,post_test_report_path
			    FROM rfi_inspection_details
			    WHERE uploaded_by = 'Engg'
			) ic ON r.id = ic.rfi_id_fk
			LEFT JOIN measurements m ON r.id = m.rfi_id_fk
			WHERE r.created_by = :createdBy
			ORDER BY r.created_at DESC
			""", nativeQuery = true)
	List<RfiListDTO> getRFIsCreatedBy(String createdBy);

	@Query(value = """
							SELECT
			    r.id AS id,
			    r.rfi_id AS rfi_Id,
			    r.project_name AS project,
			    r.structure AS structure,
			    r.element AS element,
			    r.activity AS activity,
			    r.created_by AS createdBy,
			    r.description AS rfiDescription,
			    r.name_of_representative AS nameOfRepresentative,
			    r.assigned_person_client AS assignedPersonClient,
			    TO_CHAR(r.date_of_submission, 'DD-MM-YYYY') AS dateOfSubmission,
			    TO_CHAR(r.date_of_inspection, 'DD-MM-YYYY') AS dateOfInspection,
			    TO_CHAR(r.time_of_inspection, 'HH24:MI') AS timeOfInspection,
			    TO_CHAR(
			        (ico.inspection_date + ico.time_of_inspection),
			        'DD-MM-YYYY HH24:MI'
			    ) AS contractorSubmittedOn,
			    ico.inspection_status AS inspectionStatus,
			    r.status AS status,
			    ic.test_insite_lab AS approvalStatus,
			    rv.action AS ValidationStatus,
			    r.action AS action,
			    m.measurement_type AS measurementType,
			    m.total_qty AS totalQty,
			    ico.site_image AS imgContractor,
			    ic.site_image AS imgClient,
			    ico.post_test_report_path AS testResCon,
			    ic.post_test_report_path AS testResEngg,
			    r.project_name AS projectName,
			    r.contract_short_name AS contractName
			FROM rfi_data r
			LEFT JOIN (
			    SELECT rfi_id_fk, site_image, inspection_status, post_test_report_path, inspection_date, time_of_inspection
			    FROM rfi_inspection_details
			    WHERE uploaded_by != 'Engg'
			) ico ON r.id = ico.rfi_id_fk
			LEFT JOIN (
			    SELECT rfi_id_fk, site_image, test_insite_lab, post_test_report_path
			    FROM rfi_inspection_details
			    WHERE uploaded_by = 'Engg'
			) ic ON r.id = ic.rfi_id_fk
			LEFT JOIN measurements m ON r.id = m.rfi_id_fk
			LEFT JOIN (
			    SELECT rv1.*
			    FROM rfi_validation rv1
			    INNER JOIN (
			        SELECT
			            rfi_id_fk,
			            MAX(sent_for_validation_at) AS max_sent_time
			        FROM rfi_validation
			        GROUP BY rfi_id_fk
			    ) latest
			        ON rv1.rfi_id_fk = latest.rfi_id_fk
			       AND rv1.sent_for_validation_at = latest.max_sent_time
			) rv
			    ON r.id = rv.rfi_id_fk
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			  AND (r.is_deleted = false OR r.is_deleted IS NULL)
			ORDER BY r.created_at DESC
				""", nativeQuery = true)
	List<RfiListDTO> findByAssignedPersonClient(@Param("userId") String userId);
	
	
	
	
	
	@Query(value = """
								SELECT
					    r.id AS id,
					    r.rfi_id AS rfi_Id,
					    r.project_name AS project,
					    r.structure AS structure,
					    r.element AS element,
					    r.activity AS activity,
					    r.created_by AS createdBy,
					    r.description AS rfiDescription,
					    r.name_of_representative AS nameOfRepresentative,
					    r.assigned_person_client AS assignedPersonClient,
					    TO_CHAR(r.date_of_submission, 'DD-MM-YYYY') AS dateOfSubmission,
					    TO_CHAR(r.date_of_inspection, 'DD-MM-YYYY') AS dateOfInspection,
					    TO_CHAR(r.time_of_inspection, 'HH24:MI') AS timeOfInspection,
					    TO_CHAR(
					        (ico.inspection_date + ico.time_of_inspection),
					        'DD-MM-YYYY HH24:MI'
					    ) AS contractorSubmittedOn,
					    ico.inspection_status AS inspectionStatus,
					    r.status AS status,
					    ic.test_insite_lab AS approvalStatus,
					    rv.action AS ValidationStatus,
					    r.action AS action,
					    m.measurement_type AS measurementType,
					    m.total_qty AS totalQty,
					    ico.site_image AS imgContractor,
					    ic.site_image AS imgClient,
					    ico.post_test_report_path AS testResCon,
					    ic.post_test_report_path AS testResEngg,
					    r.project_name AS projectName,
					    r.contract_short_name AS contractName
					FROM rfi_data r
					LEFT JOIN (
					    SELECT rfi_id_fk, site_image, inspection_status, post_test_report_path, inspection_date, time_of_inspection
					    FROM rfi_inspection_details
					    WHERE uploaded_by != 'Engg'
					) ico ON r.id = ico.rfi_id_fk
					LEFT JOIN (
					    SELECT rfi_id_fk, site_image, test_insite_lab, post_test_report_path
					    FROM rfi_inspection_details
					    WHERE uploaded_by = 'Engg'
					) ic ON r.id = ic.rfi_id_fk
					LEFT JOIN measurements m ON r.id = m.rfi_id_fk
					LEFT JOIN (
					    SELECT rv1.*
					    FROM rfi_validation rv1
					    INNER JOIN (
					        SELECT
					            rfi_id_fk,
					            MAX(sent_for_validation_at) AS max_sent_time
					        FROM rfi_validation
					        GROUP BY rfi_id_fk
					    ) latest
					        ON rv1.rfi_id_fk = latest.rfi_id_fk
					       AND rv1.sent_for_validation_at = latest.max_sent_time
					) rv
					    ON r.id = rv.rfi_id_fk
					WHERE r.dy_hod_user_id = :userId
					  AND (r.is_deleted = false OR r.is_deleted IS NULL)
					ORDER BY r.created_at DESC
			""", nativeQuery = true)
List<RfiListDTO> findByDyHod(@Param("userId") String userId);
	
	
	
	@Query(value = """
						SELECT
			    r.id AS id,
			    r.rfi_id AS rfi_Id,
			    r.project_name AS project,
			    r.structure AS structure,
			    r.element AS element,
			    r.activity AS activity,
			    r.created_by AS createdBy,
			    r.description AS rfiDescription,
			    r.name_of_representative AS nameOfRepresentative,
			    r.assigned_person_client AS assignedPersonClient,
			    TO_CHAR(r.date_of_submission, 'DD-MM-YYYY') AS dateOfSubmission,
			    TO_CHAR(r.date_of_inspection, 'DD-MM-YYYY') AS dateOfInspection,
			    TO_CHAR(r.time_of_inspection, 'HH24:MI') AS timeOfInspection,
			    TO_CHAR(
			        (ico.inspection_date + ico.time_of_inspection),
			        'DD-MM-YYYY HH24:MI'
			    ) AS contractorSubmittedOn,
			    ico.inspection_status AS inspectionStatus,
			    r.status AS status,
			    ic.test_insite_lab AS approvalStatus,
			    rv.action AS ValidationStatus,
			    r.action AS action,
			    m.measurement_type AS measurementType,
			    m.total_qty AS totalQty,
			    ico.site_image AS imgContractor,
			    ic.site_image AS imgClient,
			    ico.post_test_report_path AS testResCon,
			    ic.post_test_report_path AS testResEngg,
			    r.project_name AS projectName,
			    r.contract_short_name AS contractName
			FROM rfi_data r
			LEFT JOIN (
			    SELECT rfi_id_fk, site_image, inspection_status, post_test_report_path, inspection_date, time_of_inspection
			    FROM rfi_inspection_details
			    WHERE uploaded_by != 'Engg'
			) ico ON r.id = ico.rfi_id_fk
			LEFT JOIN (
			    SELECT rfi_id_fk, site_image, test_insite_lab, post_test_report_path
			    FROM rfi_inspection_details
			    WHERE uploaded_by = 'Engg'
			) ic ON r.id = ic.rfi_id_fk
			LEFT JOIN measurements m ON r.id = m.rfi_id_fk
			LEFT JOIN (
			    SELECT rv1.*
			    FROM rfi_validation rv1
			    INNER JOIN (
			        SELECT
			            rfi_id_fk,
			            MAX(sent_for_validation_at) AS max_sent_time
			        FROM rfi_validation
			        GROUP BY rfi_id_fk
			    ) latest
			        ON rv1.rfi_id_fk = latest.rfi_id_fk
			       AND rv1.sent_for_validation_at = latest.max_sent_time
			) rv
			    ON r.id = rv.rfi_id_fk
			WHERE r.contract_id IN (:contracts)
			  AND (r.is_deleted = false OR r.is_deleted IS NULL)
			ORDER BY r.created_at DESC
			""", nativeQuery = true)
List<RfiListDTO> findContractorRfisByResponsibleContracts( @Param("contracts") List<String> contracts);

	@Query(value = "SELECT COUNT(id) FROM rfi_data where is_deleted = false ", nativeQuery = true)
	int countOfAllRfiCreatedSoFar();
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.dy_hod_user_id = :userId
		      AND (is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		int countByDyHodUserId(@Param("userId") String userId);
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE (is_deleted = false OR r.is_deleted IS NULL)
		      AND r.contract_id IN (:contracts)
		    """, nativeQuery = true)
		int rfiCountContractor(@Param("contracts") List<String> contracts);
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		int countByAssignedPersonUserId(@Param("userId") String userId);
	
	
	int countByCreatedBy(String createdBy);
	
	

	

	
	
	
	
	

	@Query(value = "SELECT r.id, r.status , i.inspection_status as ApprovalStatus, r.rfi_id AS rfiId FROM rfi_data r \r\n"
			+ "left join rfi_inspection_details i \r\n" + "on r.id = i.rfi_id_fk and uploaded_by = 'Engg'\r\n"
			+ "WHERE r.id = :id", nativeQuery = true)
	Optional<RfiStatusProjection> findStatusById(@Param("id") Long id);
	
	
	




	@Query(value = """
		    SELECT

		        MAX(p.project_name) AS project,

		        MAX(r.consultant) AS consultant,

		        MAX(c.contract_short_name) AS contract,
		        
				MAX(r.rfi_category) AS rfiCategory,

		        MAX(r.created_by) AS contractor,

		        MAX(r.contract_id) AS "contractId",

		        MAX(r.rfi_id) AS "rfiId",

		        MAX(r.status) AS "rfiStatus",

		        MAX(
		            CONCAT(
		                TO_CHAR(r.contractor_submitted_on, 'MM-DD-YYYY'),
		                ' ',
		                TO_CHAR(r.contractor_submitted_on, 'HH24:MI')
		            )
		        ) AS "conInspectedOn",

		        MAX(
		            CONCAT(
		                TO_CHAR(r.engineer_submitted_on, 'MM-DD-YYYY'),
		                ' ',
		                TO_CHAR(r.engineer_submitted_on, 'HH24:MI')
		            )
		        ) AS "enggInspectedOn",
				
				MAX(
				    COALESCE(
				        NULLIF(TRIM(r.location), ''),
				        NULLIF(TRIM(ico.location), ''),
				        NULLIF(TRIM(ic.location), '')
				    )
				) AS location,
		        MAX(
		            TO_CHAR(
		                r.date_of_inspection,
		                'MM-DD-YYYY'
		            )
		        ) AS "proposedInspectionDate",

		        MAX(
		            TO_CHAR(
		                r.time_of_inspection,
		                'HH24:MI'
		            )
		        ) AS "proposedInspectionTime",

		        MAX(description_data.rfi_description)
		            AS "rfiDescription",

		        MAX(enclosure_data.enclosures)
		            AS enclosures,
		            
	            MAX(it.item_name) AS item,

	            MAX(material_data.sub_category) AS material,
	            
	            MAX(r.rfi_required) AS rfiRequired,
	            
	            MAX(boq_item) AS billItem,
	            
	            
	             /* 30 */
	            MAX(ico.description_enclosure) AS "conInspRemarks",
	            
	             /* 30 */
	            MAX(ic.description_enclosure) AS "enggInspRemarks",
	            
	                			   (
                BOOL_OR(COALESCE(r.is_reopened, FALSE))
                AND MAX(r.status) NOT IN (
                    'INSPECTION_DONE',
                    'CANCELLED',
                    'DELETED',
                    'REJECTED'
                )
			        ) AS "isRfiReOpened",
			        
			    MAX(eu.contractor_name) AS "engineerAuthority",
	            
	            				/* 36 */
				MAX(r.fdd_test_pit_nos) AS "fddTestPitNos",
				
				/* 37 */
				MAX(r.field_compaction_percentage) AS "fieldCompactionPercentage",
				
				/* 38 */
				MAX(r.manpower_deployment) AS "manpowerDeployment",
				
				/* 39 */
				MAX(r.mp_deployment_details) AS "mpDeploymentDetails",

		        MAX(rep.user_name)
		            AS "contractorRepresentative",

		        MAX(assigned.assigned_names)
		            AS "clientRepresentative",

		        MAX(r.description)
		            AS "descriptionByContractor",

		        MAX(v.action)
		            AS "validationStatus",

		        MAX(v.remarks)
		            AS remarks,

		        MAX(v.comment)
		            AS "validationComments",

		        MAX(ic.selfie_path)
		            AS "selfieClient",

		        MAX(ico.selfie_path)
		            AS "selfieContractor",

		        MAX(ic.site_image)
		            AS "imagesUploadedByClient",

		        MAX(ico.site_image)
		            AS "imagesUploadedByContractor",
		            
		        MAX(ico.test_insite_lab)
		            AS "testType",
		            
		        MAX(ic.inspection_status)
		            AS "testStatus",

		        MAX(ico.test_site_documents)
		            AS "testSiteDocumentsContractor",

		        MAX(ico.post_test_report_path)
		            AS "testResultContractor",

		        MAX(ic.post_test_report_path)
		            AS "testResultEngineer",

		        MAX(ico.supporting_documents)
		            AS "conSupportFilePaths",

		        MAX(ic.supporting_documents)
		            AS "enggSupportFilePaths",
		        MAX(r.rejection_reason) AS clearActualsRejectedReason,    
		        
		        MAX(rej.user_name) AS clearActualsRejectedUserName,
		        
				MAX(ropn.user_name) AS reopenedBy,
			    
			    MAX(r.reopen_reason) AS reopenedReason,

		        MAX(ua.attachmentData)
		            AS "attachmentData"

		    FROM rfi_data r

		    LEFT JOIN project p
		        ON r.project_id = p.project_id

		    LEFT JOIN contract c
		        ON r.contract_id = c.contract_id
		        
		    LEFT JOIN contractor eu
		    ON c.authority_engineer = eu.contractor_id
		    
		    /*RFI Actuals Cleared User */
	        LEFT JOIN "user" rej
	          ON LOWER(TRIM(rej.user_id))
	               = LOWER(TRIM(r.rejected_by))

		    LEFT JOIN structure s
		        ON r.structure_id = s.structure_id

		    LEFT JOIN inspection_items it
		        ON r.item = it.item_id

				/* ACTIVITY */
				LEFT JOIN LATERAL (
				    SELECT
				        STRING_AGG(
				            activity_name,
				            ', '
				            ORDER BY first_activity_id
				        ) AS activity
				    FROM (
				        SELECT
				            a1.p6_activity_name AS activity_name,
				            MIN(a1.p6_activity_id) AS first_activity_id
				        FROM p6_activities a1
				        WHERE a1.p6_activity_id::text = ANY(
				            string_to_array(
				                replace(
				                    COALESCE(r.activity, ''),
				                    ' ',
				                    ''
				                ),
				                ','
				            )
				        )
				        GROUP BY a1.p6_activity_name
				    ) unique_activities
				) activity_data ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT
		            STRING_AGG(
		                rd1.rfi_description,
		                ', '
		                ORDER BY rd1.id
		            ) AS rfi_description
		        FROM rfi_description rd1
		        WHERE rd1.id::text = ANY(
		            string_to_array(
		                replace(
		                    COALESCE(r.rfi_description, ''),
		                    ' ',
		                    ''
		                ),
		                ','
		            )
		        )
		    ) description_data
		        ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT
		            STRING_AGG(
		                iscat.sub_category,
		                ', '
		                ORDER BY iscat.insp_sub_category_id
		            ) AS sub_category
		        FROM inspection_sub_category iscat
		        WHERE iscat.insp_sub_category_id = ANY(
		            string_to_array(
		                replace(
		                    COALESCE(r.material, ''),
		                    ' ',
		                    ''
		                ),
		                ','
		            )::BIGINT[]
		        )
		    ) material_data
		        ON TRUE

		    LEFT JOIN "user" rep
		        ON LOWER(TRIM(rep.user_id))
		           = LOWER(TRIM(r.user_id_of_representative))

		    LEFT JOIN "user" dyHod
		        ON LOWER(TRIM(dyHod.user_id))
		           = LOWER(TRIM(r.dy_hod_user_id))
		           
		           
		    /*RFI Reopen By User Join */
	        LEFT JOIN "user" ropn
	          ON LOWER(TRIM(ropn.user_id))
	               = LOWER(TRIM(r.reopened_by))       

		    LEFT JOIN LATERAL (
		        SELECT
		            STRING_AGG(
		                u.user_name,
		                ', '
		                ORDER BY u.user_name
		            ) AS assigned_names
		        FROM "user" u
		        WHERE u.user_id = ANY(
		            string_to_array(
		                replace(
		                    COALESCE(
		                        r.assigned_person_userid,
		                        ''
		                    ),
		                    ' ',
		                    ''
		                ),
		                ','
		            )
		        )
		    ) assigned
		        ON TRUE

		   /* ENCLOSURES */
	        LEFT JOIN LATERAL (
	            SELECT
	                STRING_AGG(
	                    enc.encloser_name,
	                    ', '
	                    ORDER BY enc.id
	                ) AS enclosures
	            FROM rfi_enclosure_master enc
	            WHERE enc.id::text = ANY(
	                string_to_array(
	                    replace(
	                        COALESCE(r.enclosures, ''),
	                        ' ',
	                        ''
	                    ),
	                    ','
	                )
	            )
	        ) enclosure_data
	            ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT
		            d.inspection_date,
		            d.time_of_inspection,
		            d.location,
		            d.selfie_path,
		            d.site_image,
		            d.test_insite_lab,
		            d.test_site_documents,
		            d.post_test_report_path,
		            d.supporting_documents,
		            d.description_enclosure
		        FROM rfi_inspection_details d
		        WHERE d.rfi_id_fk = r.id
		          AND d.uploaded_by != 'Engg'
		        ORDER BY d.id DESC
		        LIMIT 1
		    ) ico
		        ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT
		            d.inspection_date,
		            d.time_of_inspection,
		            d.location,
		            d.selfie_path,
		            d.site_image,
		            d.inspection_status,
		            d.post_test_report_path,
		            d.supporting_documents,
		            d.description_enclosure
		        FROM rfi_inspection_details d
		        WHERE d.rfi_id_fk = r.id
		          AND d.uploaded_by = 'Engg'
		        ORDER BY d.id DESC
		        LIMIT 1
		    ) ic
		        ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT v1.*
		        FROM rfi_validation v1
		        INNER JOIN (
		            SELECT
		                rfi_id_fk,
		                MAX(validated_on) AS max_validated_on
		            FROM rfi_validation
		            GROUP BY rfi_id_fk
		        ) v2
		            ON v1.rfi_id_fk = v2.rfi_id_fk
		           AND v1.validated_on = v2.max_validated_on
		    ) v
		        ON v.rfi_id_fk = r.id

		    LEFT JOIN (
		        SELECT
		            rfi_id_fk,
		            STRING_AGG(
		                CONCAT(
		                    file_name,
		                    '::',
		                    REPLACE(
		                        COALESCE(description, ''),
		                        '::',
		                        ''
		                    ),
		                    '##'
		                ),
		                '||'
		                ORDER BY id
		            ) AS attachmentData
		        FROM rfi_attachments
		        GROUP BY rfi_id_fk
		    ) ua
		        ON ua.rfi_id_fk = r.id

		    WHERE r.id = :id

		    GROUP BY r.id
		    """, nativeQuery = true)
		List<RfiReportDTO> getRfiReportDetails(@Param("id") long id);

	@Query(value = """
	        SELECT

	            /* 01 */
	            MAX(p.project_name) AS project,

	            /* 02 */
	            MAX(c.contract_short_name) AS contract,

	            /* 03 */
	            MAX(r.contract_id) AS "contractId",

	            /* 04 */
	            MAX(it.item_name) AS item,

	            /* 05 */
	            MAX(material_data.sub_category) AS material,

	            /* 06 */
	            MAX(r.structure_type) AS "structureType",

	            /* 07 */
	            MAX(s.structure) AS structure,

	            /* 08 */
	            MAX(COALESCE(component_data.component_names, r.component) ) AS component,

	            /* 09 */
	            MAX(COALESCE(element_data.element_names, r.element)) AS element,

	            /* 10 */
	            MAX(activity_data.activity) AS activity,

	            /* 11 */
	            MAX(description_data.rfi_description) AS "rfiDescription",

	            /* 12 */
	            MAX(r.action) AS action,

	            /* 13 */
	            MAX(r.rfi_category) AS "rfiCategory",

	            /* 14 */
	            MAX(r.type_of_rfi) AS "typeOfRfi",

	            /* 15 */
	            MAX(rep.user_name) AS "contractorRepresentative",

	            /* 16 */
	            MAX(r.created_by) AS contractor,

	            /* 17 */
	            MAX(enclosure_data.enclosures) AS enclosures,

	            /* 18 */
	            MAX(r.rfi_id) AS "rfiId",

	            /* 19 */
	            MAX(r.status) AS "rfiStatus",

	            /* 20 */
	            MAX(r.description) AS "descriptionByContractor",

	            /* 21 */
	            MAX(TO_CHAR(
	                r.date_of_submission,
	                'YYYY-MM-DD'
	            )) AS "dateOfCreation",

	            /* 22 */
	            MAX(TO_CHAR(
	                r.contractor_submitted_on,
	                'YYYY-MM-DD'
	            )) AS "conInspDate",

	            /* 23 */
	            MAX(TO_CHAR(
	                r.date_of_inspection,
	                'YYYY-MM-DD'
	            )) AS "proposedDateOfInspection",

	            /* 24 */
	            MAX(TO_CHAR(
	                r.engineer_submitted_on,
	                'YYYY-MM-DD'
	            )) AS "enggInspDate",

	            /* 25 */
	            MAX(TO_CHAR(
	                r.time_of_inspection,
	                'HH24:MI:SS'
	            )) AS "proposedInspectionTime",

	            /* 26 */
	            MAX(TO_CHAR(
	                r.contractor_submitted_on,
	                'HH24:MI:SS'
	            )) AS "conInspTime",

	            /* 27 */
	            MAX(r.dy_hod_user_id) AS "dyHodUserId",

	            /* 28 */
	            MAX(assigned.assigned_names) AS "clientRepresentative",

	            /* 29 */
	            MAX(r.client_department) AS "clientDepartment",

	            /* 30 */
	            MAX(ico.location) AS "conLocation",

	            /* 31 */
	            MAX(ic.location) AS "clientLocation",

	            /* 32 */
	            MAX(r.chainage_from) AS "chainageFrom",

	            /* 33 */
	            MAX(r.chainage_to) AS "chainageTo",

	            /* 34 */
	            MAX(r.layer) AS layer,

	            /* 35 */
	            MAX(ico.chainage) AS chainage,	            
	            
				/* 36 */
				
				MAX(r.rfi_required) AS rfiRequired,
				
				MAX(r.boq_item) AS billItem,
				
				
				MAX(r.fdd_test_pit_nos) AS "fddTestPitNos",
				
				/* 37 */
				MAX(r.field_compaction_percentage) AS "fieldCompactionPercentage",
				
				/* 38 */
				MAX(r.manpower_deployment) AS "manpowerDeployment",
				
				/* 39 */
				MAX(r.mp_deployment_details) AS "mpDeploymentDetails",

	            /* 36 */
	            MAX(v.action) AS "validationStatus",

	            /* 37 */
	            MAX(v.remarks) AS remarks,

	            /* 38 */
	            MAX(v.comment) AS "validationComments",

	            /* 39 */
	            MAX(ic.selfie_path) AS "selfieClient",

	            /* 40 */
	            MAX(ico.selfie_path) AS "selfieContractor",

	            /* 41 */
	            MAX(ic.site_image) AS "imagesUploadedByClient",

	            /* 42 */
	            MAX(ico.site_image) AS "imagesUploadedByContractor",

	            /* 43 */
	            MAX(ico.test_insite_lab) AS "typeOfTest",

	            /* 44 */
	            MAX(ic.inspection_status) AS "testStatus",

	            /* 45 */
	            MAX(ic.ae_remarks) AS "engineerRemarks",

	            /* 46 */
	            MAX(ico.test_site_documents) AS "testSiteDocumentsContractor",

	            /* 47 */
	            MAX(ico.post_test_report_path) AS "testResultContractor",

	            /* 48 */
	            MAX(ic.post_test_report_path) AS "testResultEngineer",

	            /* 49 */
	            MAX(dyHod.user_name) AS "dyHodUserName",

	            /* 50 */
	            MAX(ico.supporting_documents) AS "conSupportFilePaths",

	            /* 51 */
	            MAX(ic.supporting_documents) AS "enggSupportFilePaths",
	            	            
	            MAX(r.created_by) AS rfiRaisedByName,
	            
	            MAX(ico.submitted_by) AS "inspectedByName",

	            MAX(ic.submitted_by) AS "verifiedByName",
	            MAX(eu.contractor_name) AS "engineerAuthority",
	            MAX(ico.description_enclosure) AS "conInspComment",
	            MAX(ic.description_enclosure) AS "enggInspComment",
    			   (
                BOOL_OR(COALESCE(r.is_reopened, FALSE))
                AND MAX(r.status) NOT IN (
                    'INSPECTION_DONE',
                    'CANCELLED',
                    'DELETED',
                    'REJECTED'
                )
			        ) AS "isRfiReOpened",
			        
			    MAX(r.rejection_reason) AS clearActualsRejectedReason,
			    
			    MAX(rej.user_name) AS clearActualsRejectedUserName,
			    
			    MAX(ropn.user_name) AS reopenedBy,
			    
			    MAX(r.reopen_reason) AS reopenedReason,
	            
	            MAX(ua.attachmentData) AS "attachmentData"


	        FROM rfi_data r


	        /* PROJECT */
	        LEFT JOIN project p
	            ON r.project_id = p.project_id


	        /* CONTRACT */
	        LEFT JOIN contract c
	            ON r.contract_id = c.contract_id
	            
	       LEFT JOIN contractor eu
		   ON c.authority_engineer = eu.contractor_id


	        /* STRUCTURE */
	        LEFT JOIN structure s
	            ON r.structure_id = s.structure_id


	        /* ITEM */
	        LEFT JOIN inspection_items it
	            ON r.item = it.item_id
	            
	            
	            
			LEFT JOIN LATERAL (
			    SELECT
			        STRING_AGG(
			            DISTINCT pa.component,
			            ', ' ORDER BY pa.component
			        ) AS component_names
			    FROM p6_activities pa
			    WHERE CAST(pa.p6_activity_id AS TEXT) = ANY(
			        string_to_array(
			            REPLACE(COALESCE(r.component, ''), ' ', ''),
			            ','
			        )
			    )
			) component_data ON TRUE
			
			LEFT JOIN LATERAL (
			    SELECT
			        STRING_AGG(
			            DISTINCT pa.component_id,
			            ', ' ORDER BY pa.component_id
			        ) AS element_names
			    FROM p6_activities pa
			    WHERE CAST(pa.p6_activity_id AS TEXT) = ANY(
			        string_to_array(
			            REPLACE(COALESCE(r.element, ''), ' ', ''),
			            ','
			        )
			    )
			) element_data ON TRUE


				/* ACTIVITY */
				LEFT JOIN LATERAL (
				    SELECT
				        STRING_AGG(
				            activity_name,
				            ', '
				            ORDER BY first_activity_id
				        ) AS activity
				    FROM (
				        SELECT
				            a1.p6_activity_name AS activity_name,
				            MIN(a1.p6_activity_id) AS first_activity_id
				        FROM p6_activities a1
				        WHERE a1.p6_activity_id::text = ANY(
				            string_to_array(
				                replace(
				                    COALESCE(r.activity, ''),
				                    ' ',
				                    ''
				                ),
				                ','
				            )
				        )
				        GROUP BY a1.p6_activity_name
				    ) unique_activities
				) activity_data ON TRUE


	        /* ENCLOSURES */
	        LEFT JOIN LATERAL (
	            SELECT
	                STRING_AGG(
	                    enc.encloser_name,
	                    ', '
	                    ORDER BY enc.id
	                ) AS enclosures
	            FROM rfi_enclosure_master enc
	            WHERE enc.id::text = ANY(
	                string_to_array(
	                    replace(
	                        COALESCE(r.enclosures, ''),
	                        ' ',
	                        ''
	                    ),
	                    ','
	                )
	            )
	        ) enclosure_data
	            ON TRUE


	        /* RFI DESCRIPTION */
	        LEFT JOIN LATERAL (
	            SELECT
	                STRING_AGG(
	                    rd1.rfi_description,
	                    ', '
	                    ORDER BY rd1.id
	                ) AS rfi_description
	            FROM rfi_description rd1
	            WHERE rd1.id::text = ANY(
	                string_to_array(
	                    replace(
	                        COALESCE(r.rfi_description, ''),
	                        ' ',
	                        ''
	                    ),
	                    ','
	                )
	            )
	        ) description_data
	            ON TRUE


	        /* DYHOD USER */
	        LEFT JOIN "user" dyHod
	            ON LOWER(TRIM(dyHod.user_id))
	               = LOWER(TRIM(r.dy_hod_user_id))


	        /* CONTRACTOR REPRESENTATIVE */
	        LEFT JOIN "user" rep
	            ON LOWER(TRIM(rep.user_id))
	               = LOWER(TRIM(r.user_id_of_representative))
	               
			/*RFI Actuals Cleared User */
	        LEFT JOIN "user" rej
	          ON LOWER(TRIM(rej.user_id))
	               = LOWER(TRIM(r.rejected_by))
	               
			/*RFI Reopen By User Join */
	        LEFT JOIN "user" ropn
	          ON LOWER(TRIM(ropn.user_id))
	               = LOWER(TRIM(r.reopened_by))

	        /* MATERIAL */
	        LEFT JOIN LATERAL (
	            SELECT
	                STRING_AGG(
	                    iscat.sub_category,
	                    ', '
	                    ORDER BY iscat.insp_sub_category_id
	                ) AS sub_category
	            FROM inspection_sub_category iscat
	            WHERE iscat.insp_sub_category_id = ANY(
	                string_to_array(
	                    replace(
	                        COALESCE(r.material, ''),
	                        ' ',
	                        ''
	                    ),
	                    ','
	                )::BIGINT[]
	            )
	        ) material_data
	            ON TRUE


	        /* ASSIGNED CLIENT USERS */
	        LEFT JOIN LATERAL (
	            SELECT
	                STRING_AGG(
	                    u.user_name,
	                    ', '
	                    ORDER BY u.user_name
	                ) AS assigned_names
	            FROM "user" u
	            WHERE u.user_id = ANY(
	                string_to_array(
	                    replace(
	                        COALESCE(
	                            r.assigned_person_userid,
	                            ''
	                        ),
	                        ' ',
	                        ''
	                    ),
	                    ','
	                )
	            )
	        ) assigned
	            ON TRUE


	        /* CONTRACTOR INSPECTION */
	        LEFT JOIN LATERAL (
	            SELECT
	                d.site_image,
	                d.inspection_status,
	                d.test_insite_lab,
	                d.post_test_report_path,
	                d.inspection_date,
	                d.time_of_inspection,
	                d.location,
	                d.chainage,
	                d.selfie_path,
	                d.test_site_documents,
	                d.supporting_documents,
	                d.submitted_by,
	                d.description_enclosure

	            FROM rfi_inspection_details d

	            WHERE d.rfi_id_fk = r.id
	              AND d.uploaded_by != 'Engg'

	            ORDER BY d.id DESC
	            LIMIT 1

	        ) ico
	            ON TRUE


	        /* ENGINEER INSPECTION */
	        LEFT JOIN LATERAL (
	            SELECT
	                d.site_image,
	                d.inspection_status,
	                d.test_insite_lab,
	                d.post_test_report_path,
	                d.inspection_date,
	                d.location,
	                d.selfie_path,
	                d.ae_remarks,
	                d.supporting_documents,
	                d.submitted_by,
	                d.description_enclosure

	            FROM rfi_inspection_details d

	            WHERE d.rfi_id_fk = r.id
	              AND d.uploaded_by = 'Engg'

	            ORDER BY d.id DESC
	            LIMIT 1

	        ) ic
	            ON TRUE


	        /* LATEST VALIDATION */
	        LEFT JOIN LATERAL (
	            SELECT v1.*

	            FROM rfi_validation v1

	            INNER JOIN (
	                SELECT
	                    rfi_id_fk,
	                    MAX(validated_on) AS max_validated_on

	                FROM rfi_validation

	                GROUP BY rfi_id_fk

	            ) v2
	                ON v1.rfi_id_fk = v2.rfi_id_fk
	               AND v1.validated_on = v2.max_validated_on

	        ) v
	            ON v.rfi_id_fk = r.id


	        /* ATTACHMENTS */
	        LEFT JOIN (
	            SELECT
	                rfi_id_fk,

	                STRING_AGG(
	                    CONCAT(
	                        file_name,
	                        '::',
	                        REPLACE(
	                            COALESCE(description, ''),
	                            '::',
	                            ''
	                        ),
	                        '##'
	                    ),
	                    '||'
	                    ORDER BY id
	                ) AS attachmentData

	            FROM rfi_attachments

	            GROUP BY rfi_id_fk

	        ) ua
	            ON ua.rfi_id_fk = r.id


	        WHERE r.id = :id

	        GROUP BY r.id

	        """, nativeQuery = true)
	List<RfiDetailsLogDTO> getRfiReportDetailsRfiLog(
	        @Param("id") long id
	);
	
	


	
	
	

	long countByStatus(EnumRfiStatus status);
	long countByStatusIn(List<EnumRfiStatus> statuses);

	@Query("SELECT COUNT(r) FROM RFI r WHERE r.status IN :statuses")
	long countByStatuses(@Param("statuses") List<EnumRfiStatus> statuses);

	// For Contractor
	long countByStatusAndCreatedBy(EnumRfiStatus status, String createdBy);

	@Query("SELECT COUNT(r) FROM RFI r WHERE r.status IN :statuses AND r.createdBy = :createdBy AND r.isDeleted = false ")
	long countByStatusesAndCreatedBy(@Param("statuses") List<EnumRfiStatus> statuses,
			@Param("createdBy") String createdBy);

	@Query("SELECT COUNT(DISTINCT r) FROM RFI r JOIN r.inspectionDetails i "
			+ "WHERE r.status = 'INSPECTION_DONE' AND i.testInsiteLab = 'Rejected' "
			+ " AND r.isDeleted = false AND r.createdBy = :createdBy ")
	long countRejectedInspectionsByCreatedBy(@Param("createdBy") String createdBy);

	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r

		    LEFT JOIN LATERAL (
		        SELECT d.inspection_status
		        FROM rfi_inspection_details d
		        WHERE d.rfi_id_fk = r.id
		          AND d.uploaded_by = 'Engg'
		        ORDER BY d.id DESC
		        LIMIT 1
		    ) ie ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT v.action
		        FROM rfi_validation v
		        WHERE v.rfi_id_fk = r.id
		        ORDER BY v.id DESC
		        LIMIT 1
		    ) rv ON TRUE

		    WHERE ie.inspection_status = 'Accepted'
		      AND (rv.action IS NULL OR rv.action = 'APPROVED')
		      AND r.is_deleted = false
		      AND r.status = 'INSPECTION_DONE'
		    """, nativeQuery = true)
		long countAcceptedInspections();
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r

		    LEFT JOIN LATERAL (
		        SELECT d.inspection_status
		        FROM rfi_inspection_details d
		        WHERE d.rfi_id_fk = r.id
		          AND d.uploaded_by = 'Engg'
		        ORDER BY d.id DESC
		        LIMIT 1
		    ) ie ON TRUE

		    LEFT JOIN LATERAL (
		        SELECT v.action
		        FROM rfi_validation v
		        WHERE v.rfi_id_fk = r.id
		        ORDER BY v.id DESC
		        LIMIT 1
		    ) rv ON TRUE

		    WHERE (
		        (ie.inspection_status = 'Rejected'
		         AND rv.action IS NULL)
		        OR
		        (ie.inspection_status IN ('Rejected', 'Accepted')
		         AND rv.action = 'REJECTED')
		    )
		      AND r.is_deleted = false
		      AND r.status = 'INSPECTION_DONE'
		    """, nativeQuery = true)
		long countRejectedInspections();
	
	
	@Query("SELECT COUNT(DISTINCT r) FROM RFI r JOIN r.inspectionDetails i " + "WHERE r.status = 'INSPECTION_DONE' "
			+ " AND r.isDeleted = false ")
	long countClosedInspections();

	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND i.inspection_status = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countAcceptedInspectionsByAssignedTo(
		        @Param("userId") String userId);
	
	

	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND (i.inspection_status = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByAssignedTo(
		        @Param("userId") String userId);
	
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countClosedInspectionsByAssignedTo(
		        @Param("userId") String userId);
	
	
	

	
	
	//For DyHod
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND i.inspection_status = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countAcceptedInspectionsByDyHod(
		        @Param("userId") String userId);
	
	
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND (i.inspection_status = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByDyHod(
		        @Param("userId") String userId);
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countClosedInspectionsByDyHOd(
		        @Param("userId") String userId);



	
	

	
	


	// For Engineer
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status = :status
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusAndAssignedPersonUserId(
		        @Param("status") String status,
		        @Param("userId") String userId);
	
	
	// For DyHOd
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status = :status
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusAndDyHodUserId(
		        @Param("status") String status,
		        @Param("userId") String userId);
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status IN (:statuses)
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusesAndAssignedPersonUserId(
		        @Param("statuses") List<String> statuses,
		        @Param("userId") String userId);
	
	
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status IN (:statuses)
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusesAndDyHodUserId(
		        @Param("statuses") List<String> statuses,
		        @Param("userId") String userId);

	// Count by single status for regular users (includes contractor rep, engineer,
	// etc.)
	@Query("""
		    SELECT COUNT(r)
		    FROM RFI r
		    WHERE r.status = :status
		      AND r.userIdOfRepresentative = :userId
		      AND (r.isDeleted = false OR r.isDeleted IS NULL)
		    """)
		long countByStatusByRegularUser(
		        @Param("status") EnumRfiStatus status,
		        @Param("userId") String userId);

	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status IN (:statuses)
		      AND r.user_id_of_representative = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusesByRegularUser(
		        @Param("statuses") List<String> statuses,
		        @Param("userId") String userId);
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND i.inspection_status = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.user_id_of_representative = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countAcceptedInspectionsByRegularUser(
		        @Param("userId") String userId);


	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND (i.inspection_status = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.user_id_of_representative = :userId
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByRegularUser(
		        @Param("userId") String userId);

	@Query("""
		    SELECT COUNT(DISTINCT r)
		    FROM RFI r
		    JOIN r.inspectionDetails i
		    WHERE r.status = com.er.erbackend.rfi.constants.EnumRfiStatus.INSPECTION_DONE
		      AND r.userIdOfRepresentative = :userId
		      AND (r.isDeleted = false OR r.isDeleted IS NULL)
		    """)
		long countClosedInspectionsByRegularUser(
		        @Param("userId") String userId);
	

	@Query(value = "select id from rfi_data " + "where contract_id = :contract "
			+ "and structure_type = :structureType " + "and structure = :structure", nativeQuery = true)
	List<Integer> getRfiIdsByFilter(String contract, String structureType, String structure);
	
	
// Contractor rfi count based on contract_id
	
	@Query("""
		    SELECT COUNT(r)
		    FROM RFI r
		    WHERE r.status IN :statuses
		      AND r.contractId IN :contracts
		      AND (r.isDeleted = false OR r.isDeleted IS NULL)
		    """)
		long countByStatusesAndContracts(
		        @Param("statuses") List<EnumRfiStatus> statuses,
		        @Param("contracts") List<String> contracts);
	
	@Query("""
		    SELECT COUNT(r)
		    FROM RFI r
		    WHERE r.status = :status
		      AND r.contractId IN :contracts
		      AND (r.isDeleted = false OR r.isDeleted IS NULL)
		    """)
		long countByStatusAndContracts(
		        @Param("status") EnumRfiStatus status,
		        @Param("contracts") List<String> contracts);
	
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND i.inspection_status = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.contract_id IN (:contracts)
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countAcceptedInspectionsByContracts(
		        @Param("contracts") List<String> contracts);
	
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND (i.inspection_status = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.contract_id IN (:contracts)
		      AND (r.is_deleted = false OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByContracts(
		        @Param("contracts") List<String> contracts);
	
	
	
	@Query("""
		    SELECT COUNT(DISTINCT r)
		    FROM RFI r
		    JOIN r.inspectionDetails i
		    WHERE r.status = com.er.erbackend.rfi.constants.EnumRfiStatus.INSPECTION_DONE
		      AND r.contractId IN :contracts
		      AND (r.isDeleted = false OR r.isDeleted IS NULL)
		    """)
		long countClosedInspectionsByContracts(
		        @Param("contracts") List<String> contracts);
	
	
	
	
	
	
	

	@Query(value = "SELECT * FROM rfi_data WHERE id IN (:ids)", nativeQuery = true)
	List<RFI> findByIds(@Param("ids") List<Integer> ids);

	@Query(value = """
									SELECT
						    r.id AS id,
						    r.rfi_id AS rfi_Id,
						    r.project_name AS project,
						    r.structure AS structure,
						    r.element AS element,
						    r.activity AS activity,
						    r.created_by AS createdBy,
						    r.description AS rfiDescription,
						    r.assigned_person_client AS assignedPersonClient,
						    r.name_of_representative AS nameOfRepresentative,
						    TO_CHAR(r.date_of_submission, 'DD-MM-YYYY') AS dateOfSubmission,
						    TO_CHAR(r.date_of_inspection, 'DD-MM-YYYY') AS dateOfInspection,
						    TO_CHAR(r.time_of_inspection, 'HH24:MI') AS timeOfInspection,
						    TO_CHAR(
						        (ico.inspection_date + ico.time_of_inspection),
						        'DD-MM-YYYY HH24:MI'
						    ) AS contractorSubmittedOn,
						    ico.inspection_status AS inspectionStatus,
						    r.status AS status,
						    ic.test_insite_lab AS approvalStatus,
						    r.action AS action,
						    rv.action AS ValidationStatus,
						    m.measurement_type AS measurementType,
						    m.total_qty AS totalQty,
						    ico.site_image AS imgContractor,
						    ic.site_image AS imgClient,
						    ico.post_test_report_path AS testResCon,
						    ic.post_test_report_path AS testResEngg,
						    r.project_name AS projectName,
						    r.contract_short_name AS contractName
						FROM rfi_data r
						LEFT JOIN (
						    SELECT r1.rfi_id_fk, r1.site_image, r1.inspection_status, r1.post_test_report_path, r1.inspection_date, r1.time_of_inspection
						    FROM rfi_inspection_details r1
						    WHERE r1.uploaded_by != 'Engg'
						      AND r1.id = (
						          SELECT MAX(r2.id)
						          FROM rfi_inspection_details r2
						          WHERE r2.rfi_id_fk = r1.rfi_id_fk
						          AND r2.uploaded_by != 'Engg'
						      )
						) AS ico ON r.id = ico.rfi_id_fk
						LEFT JOIN (
						    SELECT r3.rfi_id_fk, r3.site_image, r3.test_insite_lab, r3.post_test_report_path
						    FROM rfi_inspection_details r3
						    WHERE r3.uploaded_by = 'Engg'
						      AND r3.id = (
						          SELECT MAX(r4.id)
						          FROM rfi_inspection_details r4
						          WHERE r4.rfi_id_fk = r3.rfi_id_fk
						          AND r4.uploaded_by = 'Engg'
						      )
						) AS ic ON r.id = ic.rfi_id_fk
						LEFT JOIN measurements m ON r.id = m.rfi_id_fk
						LEFT JOIN (
						    SELECT rv1.*
						    FROM rfi_validation rv1
						    INNER JOIN (
						        SELECT
						            rfi_id_fk,
						            MAX(sent_for_validation_at) AS max_sent_time
						        FROM rfi_validation
						        GROUP BY rfi_id_fk
						    ) latest
						        ON rv1.rfi_id_fk = latest.rfi_id_fk
						       AND rv1.sent_for_validation_at = latest.max_sent_time
						) rv
						    ON r.id = rv.rfi_id_fk
						WHERE r.user_id_of_representative = :userId
						  AND (r.is_deleted = false OR r.is_deleted IS NULL)
						ORDER BY r.created_at DESC
			""", nativeQuery = true)
	List<RfiListDTO> findByRepresentative(@Param("userId") String userId);

	@Query(value = """
			    SELECT DISTINCT u.user_name
			    FROM [user] u
			    INNER JOIN [user] mgr ON u.reporting_to_id_srfk = mgr.user_id
			    WHERE mgr.user_role_name_fk = 'Contractor'
			""", nativeQuery = true)
	List<String> findRepresentativesReportingToContractor();

	Optional<RFI> findFirstByContractIdAndStructureAndStructureType(String contractId, String structure,
			String structureType);
	
	
	


	// REpository Data inserting Method For Bulk updating theExecutive to filtered
	// rfi-Ids in Assign Executive Page
	@Transactional
	@Modifying
	@Query("UPDATE RFI r SET r.assignedPersonUserId = :userId, " + "r.clientDepartment = :department, "
			+ "r.assignedPersonClient = :client " + "WHERE r.id IN :ids")
	int bulkUpdateAssignedExecutive(@Param("userId") String userId, @Param("department") String department,
			@Param("client") String client, @Param("ids") List<Long> ids);

	@Query("SELECT r.contractorEsignDone FROM RFI r WHERE r.id = :id")
	Boolean isContractorSigned(@Param("id") Long id);

	@Query("SELECT r.engineerEsignDone FROM RFI r WHERE r.id = :id")
	Boolean isEngineerSigned(@Param("id") Long id);

	@Modifying
	@Transactional
	@Query("UPDATE RFI r SET r.contractorEsignDone = TRUE WHERE r.id = :id")
	void markContractorSigned(@Param("id") String espTxnID);

	@Modifying
	@Transactional
	@Query("UPDATE RFI r SET r.engineerEsignDone = TRUE WHERE r.id = :id")
	void markEngineerSigned(@Param("id") String espTxnID);


	

	



	

    
    
    
    
    
    
    // Dashboard Inspection count query and other status queries 
    
    
    
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    WHERE r.status NOT IN (
		        'INSPECTION_DONE',
		        'CANCELED',
		        'DELETED',
		        'VALIDATION_PENDING',
		        'REJECTED'
		    )
		    AND r.is_deleted = false
		    AND (
		        -- IT Admin / Super User: all eligible inspections
		        :accessType = 'ADMIN'

		        -- Data Admin / HOD / DyHOD:
		        -- inspections belonging to assigned contracts
		        OR (
		            :accessType = 'DATA_ADMIN'
		            AND r.contract_id IN (:contracts)
		        )

		        -- Other users: check permissions per RFI category
		        OR (
		            :accessType = 'PERMISSION'
		            AND EXISTS (
		                SELECT 1
		                FROM user_permissions up
		                WHERE up.user_id = :userId
		                  AND UPPER(up.module_name) = 'RFI'
		                  AND UPPER(up.permission_type) =
		                      UPPER(r.rfi_category::text)

		                  AND (
		                      -- Create permission:
		                      -- created by user OR assigned representative
		                      (
		                          up.can_create = true
		                          AND (
		                              r.created_by_user_id = :userId
		                              OR LOWER(
		                                  COALESCE(
		                                      r.user_id_of_representative,
		                                      ''
		                                  )
		                              ) = LOWER(:userId)
		                          )
		                      )

		                      OR

		                      -- Inspect permission:
		                      -- assigned representative
		                      (
		                          up.can_inspect = true
		                          AND LOWER(
		                              COALESCE(
		                                  r.user_id_of_representative,
		                                  ''
		                              )
		                          ) = LOWER(:userId)
		                      )

		                      OR

		                      -- Verify permission:
		                      -- user can appear among comma-separated IDs
		                      (
		                          up.can_verify = true
		                          AND :userId = ANY(
		                              string_to_array(
		                                  REPLACE(
		                                      COALESCE(
		                                          r.assigned_person_userid,
		                                          ''
		                                      ),
		                                      ' ',
		                                      ''
		                                  ),
		                                  ','
		                              )
		                          )
		                      )
		                  )
		            )
		        )
		    )
		    """, nativeQuery = true)
		long countFilteredInspections(
		        @Param("accessType") String accessType,
		        @Param("userId") String userId,
		        @Param("contracts") List<String> contracts
		);
	
	
	
	/*
     * Shared status-count query for the /status-counts endpoint.
     * Access types: ADMIN, DATA_ADMIN, PERMISSION.
     * NO_ACCESS is handled by the controller without querying.
     *
     * countType values: STATUS, APPROVED, REJECTED, CLOSED.
     * For STATUS, pass comma-separated enum names in statuses.
     */
    @Query(value = """
        SELECT COUNT(DISTINCT r.id)
        FROM rfi_data r
        LEFT JOIN LATERAL (
            SELECT d.inspection_status
            FROM rfi_inspection_details d
            WHERE d.rfi_id_fk = r.id
              AND UPPER(TRIM(COALESCE(d.uploaded_by, ''))) = 'ENGG'
            ORDER BY d.id DESC
            LIMIT 1
        ) latest_engg ON TRUE
        LEFT JOIN LATERAL (
            SELECT v.action
            FROM rfi_validation v
            WHERE v.rfi_id_fk = r.id
            ORDER BY v.id DESC
            LIMIT 1
        ) latest_validation ON TRUE
        WHERE (r.is_deleted = FALSE OR r.is_deleted IS NULL)
          AND (
                :accessType = 'ADMIN'
                OR (
                    :accessType = 'DATA_ADMIN'
                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
                )
                OR (
                    :accessType = 'PERMISSION'
                    AND EXISTS (
                        SELECT 1
                        FROM user_permissions up
                        WHERE up.user_id = :userId
                          AND UPPER(TRIM(up.module_name)) = 'RFI'
                          AND UPPER(TRIM(up.permission_type)) =
                              UPPER(TRIM(r.rfi_category::text))
                          AND (
                                (
                                    up.can_create = TRUE
                                    AND (
                                        r.created_by_user_id = :userId
                                        OR LOWER(TRIM(COALESCE(r.user_id_of_representative, ''))) =
                                           LOWER(TRIM(:userId))
                                    )
                                )
                                OR (
                                    up.can_inspect = TRUE
                                    AND LOWER(TRIM(COALESCE(r.user_id_of_representative, ''))) =
                                        LOWER(TRIM(:userId))
                                )
                                OR (
                                    up.can_verify = TRUE
                                    AND :userId = ANY(
                                        string_to_array(
                                            REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
                                            ','
                                        )
                                    )
                                )
                                OR (
                                    up.can_validate = TRUE
                                    AND LOWER(TRIM(COALESCE(r.dy_hod_user_id, ''))) =
                                        LOWER(TRIM(:userId))
                                )
                                OR (
                                    up.can_view = TRUE
                                    AND (
                                        r.created_by_user_id = :userId
                                        OR LOWER(TRIM(COALESCE(r.user_id_of_representative, ''))) =
                                           LOWER(TRIM(:userId))
                                        OR :userId = ANY(
                                            string_to_array(
                                                REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
                                                ','
                                            )
                                        )
                                        OR LOWER(TRIM(COALESCE(r.dy_hod_user_id, ''))) =
                                           LOWER(TRIM(:userId))
                                    )
                                )
                          )
                    )
                )
          )
          AND (
                (
                    :countType = 'STATUS'
                    AND r.status = ANY(
                        string_to_array(COALESCE(CAST(:statuses AS TEXT), ''), ',')
                    )
                )
					OR (
					    :countType = 'REOPENED'
					    AND r.is_reopened = TRUE
					    AND r.status NOT IN (
					        'INSPECTION_DONE',
					        'CANCELLED',
					        'DELETED',
					        'REJECTED'
					    )
					)
				OR (
				    :countType = 'APPROVED'
				    AND r.status = 'INSPECTION_DONE'
				    AND UPPER(TRIM(COALESCE(latest_engg.inspection_status, ''))) = 'ACCEPTED'
				)
				
				OR (
					    :countType = 'REJECTED'
					    AND (
					        r.status = 'REJECTED'
					        OR (
					            r.status = 'INSPECTION_DONE'
					            AND UPPER(TRIM(COALESCE(latest_engg.inspection_status, ''))) = 'REJECTED'
					        )
					    )
					)
							OR (
							    :countType = 'CLOSED'
							    AND (
							        r.status = 'REJECTED'
							        OR (
							            r.status = 'INSPECTION_DONE'
							            AND EXISTS (
							                SELECT 1
							                FROM rfi_inspection_details d
							                WHERE d.rfi_id_fk = r.id
							            )
							        )
							    )
							)
          )
        """, nativeQuery = true)
    long countStatusCountsByAccess(
            @Param("accessType") String accessType,
            @Param("userId") String userId,
            @Param("contracts") List<String> contracts,
            @Param("countType") String countType,
            @Param("statuses") String statuses
    );
    
    
    
    @Query(value = """
    	    SELECT COUNT(DISTINCT r.id)
    	    FROM rfi_data r
    	    JOIN rfi_validation rv
    	        ON rv.rfi_id_fk = r.id
    	    WHERE (r.is_deleted = FALSE OR r.is_deleted IS NULL)
    	      AND r.status = 'VALIDATION_PENDING'
    	      AND (
    	            -- 1. IT Admin
    	            :accessType = 'ADMIN'

    	            -- 2. Permission-based access
    	            OR (
    	                :accessType = 'PERMISSION'
    	                AND EXISTS (
    	                    SELECT 1
    	                    FROM user_permissions up
    	                    WHERE up.user_id = :userId
    	                      AND UPPER(TRIM(up.module_name)) = 'RFI'
    	                      AND UPPER(TRIM(up.permission_type)) =
    	                          UPPER(TRIM(r.rfi_category::text))
    	                      AND (
    	                            -- CREATE
    	                            (
    	                                :canCreate = TRUE
    	                                AND up.can_create = TRUE
    	                                AND (
    	                                    r.created_by_user_id = :userId
    	                                    OR LOWER(COALESCE(
    	                                        r.user_id_of_representative, ''
    	                                    )) = LOWER(:userId)
    	                                )
    	                            )

    	                            -- INSPECT
    	                            OR (
    	                                :canInspect = TRUE
    	                                AND up.can_inspect = TRUE
    	                                AND LOWER(COALESCE(
    	                                    r.user_id_of_representative, ''
    	                                )) = LOWER(:userId)
    	                            )

    	                            -- VERIFY
    	                            OR (
    	                                :canVerify = TRUE
    	                                AND up.can_verify = TRUE
    	                                AND :userId = ANY(
    	                                    string_to_array(
    	                                        REPLACE(
    	                                            COALESCE(
    	                                                r.assigned_person_userid, ''
    	                                            ),
    	                                            ' ',
    	                                            ''
    	                                        ),
    	                                        ','
    	                                    )
    	                                )
    	                            )

    	                            -- VALIDATE
    	                            OR (
    	                                :canValidate = TRUE
    	                                AND up.can_validate = TRUE
    	                                AND EXISTS (
    	                                    SELECT 1
    	                                    FROM rfi_validation rv_user
    	                                    WHERE rv_user.rfi_id_fk = r.id
    	                                      AND rv_user.sent_to_user_id = :userId
    	                                )
    	                            )
    	                      )
    	                )
    	            )

    	            -- 3. HOD
    	            OR (
    	                :accessType = 'HOD'
    	                AND CAST(r.contract_id AS TEXT) IN (:contracts)
    	            )

    	            -- 4. Data Admin
    	            OR (
    	                :accessType = 'DATA_ADMIN'
    	                AND CAST(r.contract_id AS TEXT) IN (:contracts)
    	            )
    	      )
    	    """, nativeQuery = true)
    	long countValidationPendingByAccess(
    	        @Param("accessType") String accessType,
    	        @Param("userId") String userId,
    	        @Param("contracts") List<String> contracts,
    	        @Param("canCreate") boolean canCreate,
    	        @Param("canInspect") boolean canInspect,
    	        @Param("canVerify") boolean canVerify,
    	        @Param("canValidate") boolean canValidate
    	);
    
    
    

	
	
	
	
			// ===================== INSPECTION PAGE TABLE LIST =====================
			
			@Query(value = """
					SELECT
					    r.id AS id,
					    r.rfi_id AS rfi_Id,
					    r.rfi_category::text AS rfiCategory,
					    r.inspection_mode AS inspectionMode,
					    r.rfi_required AS isRfiRequired,
			
					    p.project_name AS project,
					    p.project_name AS projectName,
					    s.structure AS structure,
					    r.structure_type AS structureType,
					    r.item AS item,
					    r.material AS materials,
					    r.element AS element,
					    r.activity AS activity,
					    r.created_by AS createdBy,
					    r.description AS rfiDescription,
			
					    rep.user_name AS nameOfRepresentative,
					    assigned.assigned_names AS assignedPersonClient,
			
					    r.contract_id AS contractId,
					    c.contract_short_name AS contractName,
			
					    TO_CHAR(r.date_of_submission, 'DD-MM-YYYY')
					        AS dateOfSubmission,
			
					    TO_CHAR(r.date_of_inspection, 'DD-MM-YYYY')
					        AS dateOfInspection,
			
					    TO_CHAR(r.time_of_inspection, 'HH24:MI')
					        AS timeOfInspection,
			
					    TO_CHAR(
					        r.contractor_submitted_on,
					        'DD-MM-YYYY HH24:MI'
					    ) AS contractorSubmittedOn,
			
					    ico.test_insite_lab AS inspectionStatus,
					    r.status AS status,
					    ic.inspection_status AS approvalStatus,
					    rv.action AS validationStatus,
					    r.action AS action,
					    ico.post_test_report_path AS testResCon,
					    ic.post_test_report_path AS testResEngg
			
					FROM rfi_data r
			
					-- PROJECT
					LEFT JOIN project p
					    ON r.project_id = p.project_id
			
					-- CONTRACT
					LEFT JOIN contract c
					    ON r.contract_id = c.contract_id
			
					-- STRUCTURE
					LEFT JOIN structure s
					    ON r.structure_id = s.structure_id
			
					-- REPRESENTATIVE
					LEFT JOIN "user" rep
					    ON rep.user_id = r.user_id_of_representative
			
					-- ASSIGNED PERSONS
					LEFT JOIN LATERAL (
					    SELECT
					        STRING_AGG(
					            u.user_name,
					            ', '
					            ORDER BY u.user_name
					        ) AS assigned_names
					    FROM "user" u
					    WHERE u.user_id = ANY(
					        string_to_array(
					            REPLACE(
					                COALESCE(r.assigned_person_userid, ''),
					                ' ',
					                ''
					            ),
					            ','
					        )
					    )
					) assigned ON TRUE
			
					-- LATEST CONTRACTOR INSPECTION
					LEFT JOIN LATERAL (
					    SELECT
					        d.site_image,
					        d.inspection_status,
					        d.test_insite_lab,
					        d.post_test_report_path,
					        d.inspection_date,
					        d.time_of_inspection
					    FROM rfi_inspection_details d
					    WHERE d.rfi_id_fk = r.id
					      AND d.uploaded_by <> 'Engg'
					    ORDER BY d.id DESC
					    LIMIT 1
					) ico ON TRUE
			
					-- LATEST ENGINEER INSPECTION
					LEFT JOIN LATERAL (
					    SELECT
					        d.site_image,
					        d.test_insite_lab,
					        d.inspection_status,
					        d.post_test_report_path
					    FROM rfi_inspection_details d
					    WHERE d.rfi_id_fk = r.id
					      AND d.uploaded_by = 'Engg'
					    ORDER BY d.id DESC
					    LIMIT 1
					) ic ON TRUE
			
					-- LATEST VALIDATION
					LEFT JOIN LATERAL (
					    SELECT
					        v.action
					    FROM rfi_validation v
					    WHERE v.rfi_id_fk = r.id
					    ORDER BY v.id DESC
					    LIMIT 1
					) rv ON TRUE
			
					WHERE
			
					    -- EXCLUDE DELETED AND COMPLETED RFIs
					    r.is_deleted = FALSE
					    AND r.status NOT IN (
					        'INSPECTION_DONE',
					        'CANCELED',
					        'DELETED',
					        'VALIDATION_PENDING',
					        'REJECTED'
					    )
			
					    -- ROLE / PERMISSION ACCESS
					    AND (
					        -- IT ADMIN / SUPER USER
					        :accessType = 'ADMIN'
			
					        OR
			
					        -- DATA ADMIN / HOD / DYHOD
					        -- CONTRACTS ASSIGNED THROUGH contract_executive
					        (
					            :accessType = 'DATA_ADMIN'
					            AND r.contract_id IN (:contracts)
					        )
			
					        OR
			
					        -- OTHER USERS: CATEGORY-SPECIFIC PERMISSIONS
					        (
					            :accessType = 'PERMISSION'
			
					            AND EXISTS (
					                SELECT 1
					                FROM user_permissions up
					                WHERE up.user_id = :userId
					                  AND UPPER(up.module_name) = 'RFI'
					                  AND UPPER(up.permission_type) =
					                      UPPER(r.rfi_category::text)
			
					                  AND (
					                      -- CREATE:
					                      -- CREATED BY USER OR ASSIGNED REPRESENTATIVE
					                      (
					                          up.can_create = TRUE
					                          AND (
					                              r.created_by_user_id = :userId
			
					                              OR LOWER(
					                                  COALESCE(
					                                      r.user_id_of_representative,
					                                      ''
					                                  )
					                              ) = LOWER(:userId)
					                          )
					                      )
			
					                      OR
			
					                      -- INSPECT:
					                      -- ASSIGNED REPRESENTATIVE
					                      (
					                          up.can_inspect = TRUE
					                          AND LOWER(
					                              COALESCE(
					                                  r.user_id_of_representative,
					                                  ''
					                              )
					                          ) = LOWER(:userId)
					                      )
			
					                      OR
			
					                      -- VERIFY:
					                      -- USER ID MAY BE ONE OF MULTIPLE ASSIGNEES
					                      (
					                          up.can_verify = TRUE
					                          AND :userId = ANY(
					                              string_to_array(
					                                  REPLACE(
					                                      COALESCE(
					                                          r.assigned_person_userid,
					                                          ''
					                                      ),
					                                      ' ',
					                                      ''
					                                  ),
					                                  ','
					                              )
					                          )
					                      )
					                  )
					            )
					        )
					    )
			
					    -- PROJECT FILTER
					    AND (
					        CAST(:projectId AS TEXT) IS NULL
					        OR CAST(:projectId AS TEXT) = ''
					        OR r.project_id = CAST(:projectId AS TEXT)
					    )
			
					    -- CONTRACT FILTER
					    AND (
					        CAST(:contractId AS TEXT) IS NULL
					        OR CAST(:contractId AS TEXT) = ''
					        OR r.contract_id = CAST(:contractId AS TEXT)
					    )
			
					    -- STRUCTURE FILTER
					    AND (
					        CAST(:structureId AS INTEGER) IS NULL
					        OR r.structure_id = CAST(:structureId AS INTEGER)
					    )
			
					    -- STRUCTURE TYPE FILTER
					    AND (
					        CAST(:structureType AS TEXT) IS NULL
					        OR CAST(:structureType AS TEXT) = ''
					        OR r.structure_type = CAST(:structureType AS TEXT)
					    )
			
					    -- ITEM FILTER
					    AND (
					        CAST(:itemId AS INTEGER) IS NULL
					        OR r.item = CAST(:itemId AS INTEGER)
					    )
			
					    -- MATERIAL FILTER
					    -- r.material stores comma-separated IDs
					    AND (
					        CAST(:materialId AS TEXT) IS NULL
					        OR CAST(:materialId AS TEXT) = ''
					        OR CAST(:materialId AS TEXT) = ANY(
					            string_to_array(
					                REPLACE(
					                    COALESCE(r.material, ''),
					                    ' ',
					                    ''
					                ),
					                ','
					            )
					        )
					    )
			
					    -- RFI CATEGORY FILTER
					    AND (
					        CAST(:rfiCategory AS TEXT) IS NULL
					        OR CAST(:rfiCategory AS TEXT) = ''
					        OR UPPER(r.rfi_category::text) =
					           UPPER(CAST(:rfiCategory AS TEXT))
					    )
			
					    -- QUALITY / SAFETY DESCRIPTION FILTER
					    -- r.rfi_description stores comma-separated IDs
					    AND (
					        CAST(:qualityOrSafetyId AS INTEGER) IS NULL
					        OR EXISTS (
					            SELECT 1
					            FROM unnest(
					                string_to_array(
					                    REPLACE(
					                        COALESCE(r.rfi_description, ''),
					                        ' ',
					                        ''
					                    ),
					                    ','
					                )
					            ) AS selected_description(description_id)
					            WHERE selected_description.description_id =
					                  CAST(:qualityOrSafetyId AS TEXT)
					        )
					    )
			
					    -- STATUS FILTER
					    AND (
					        CAST(:filterStatus AS TEXT) IS NULL
					        OR CAST(:filterStatus AS TEXT) = ''
					        OR r.status = ANY(
					            string_to_array(
					                REPLACE(
					                    CAST(:filterStatus AS TEXT),
					                    ' ',
					                    ''
					                ),
					                ','
					            )
					        )
					    )
					    AND (
							    CAST(:rfiId AS BIGINT) IS NULL
							    OR r.id = CAST(:rfiId AS BIGINT)
							)
			
					ORDER BY r.created_at DESC
			
					""", nativeQuery = true)
			List<RfiListDTO> findFilteredRfis(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("projectId") String projectId,
					@Param("contractId") String contractId, @Param("structureId") Integer structureId,
					@Param("structureType") String structureType, @Param("itemId") Integer itemId,
					@Param("materialId") String materialId, @Param("rfiCategory") String rfiCategory,
					@Param("qualityOrSafetyId") Integer qualityOrSafetyId, @Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			// Inspection page All filters queries
			// ============================================================
			// RFI CATEGORY
			// ============================================================
			@Query(value = """
					        SELECT DISTINCT
					            r.rfi_category::text AS rfiCategory
					        FROM rfi_data r
					        WHERE
					            (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					            AND (
					                CAST(:projectId AS TEXT) IS NULL
					                OR CAST(:projectId AS TEXT) = ''
					                OR CAST(r.project_id AS TEXT) =
					                   CAST(:projectId AS TEXT)
					            )
					            AND (
					                CAST(:contractId AS TEXT) IS NULL
					                OR CAST(:contractId AS TEXT) = ''
					                OR CAST(r.contract_id AS TEXT) =
					                   CAST(:contractId AS TEXT)
					            )
					            AND (
					                CAST(:structureId AS INTEGER) IS NULL
					                OR r.structure_id =
					                   CAST(:structureId AS INTEGER)
					            )
					            AND (
					                CAST(:structureType AS TEXT) IS NULL
					                OR CAST(:structureType AS TEXT) = ''
					                OR r.structure_type =
					                   CAST(:structureType AS TEXT)
					            )
					            AND (
					                CAST(:itemId AS INTEGER) IS NULL
					                OR r.item =
					                   CAST(:itemId AS INTEGER)
					            )
					            AND (
					                CAST(:materialId AS TEXT) IS NULL
					                OR CAST(:materialId AS TEXT) = ''
					                OR CAST(:materialId AS TEXT) = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.material, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            )
					            AND (
					                CAST(:qualityOrSafetyId AS INTEGER) IS NULL
					                OR CAST(:qualityOrSafetyId AS TEXT) = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.rfi_description, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            )
					            AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					        ORDER BY r.rfi_category::text
					        """, nativeQuery = true)
			List<String> getRfiFilterCategories(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("projectId") String projectId,
					@Param("contractId") String contractId, @Param("structureId") Integer structureId,
					@Param("structureType") String structureType, @Param("itemId") Integer itemId,
					@Param("materialId") String materialId, @Param("qualityOrSafetyId") Integer qualityOrSafetyId,
					@Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			// ============================================================
			// PROJECT
			// ============================================================
			@Query(value = """
					         SELECT DISTINCT
					             p.project_id AS projectId,
					             p.project_name AS projectName
					         FROM rfi_data r
					         INNER JOIN project p
					             ON r.project_id = p.project_id
					         WHERE
					             (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					             AND p.project_name IS NOT NULL
					             AND p.project_name <> ''
					             -- CONTRACT
					             AND (
					                 CAST(:contractId AS TEXT) IS NULL
					                 OR CAST(:contractId AS TEXT) = ''
					                 OR CAST(r.contract_id AS TEXT) =
					                    CAST(:contractId AS TEXT)
					             )
					             -- RFI CATEGORY
					             AND (
					                 CAST(:rfiCategory AS TEXT) IS NULL
					                 OR CAST(:rfiCategory AS TEXT) = ''
					                 OR r.rfi_category::text =
					                    CAST(:rfiCategory AS TEXT)
					             )
					             -- ITEM
					             AND (
					                 CAST(:itemId AS INTEGER) IS NULL
					                 OR r.item =
					                    CAST(:itemId AS INTEGER)
					             )
					             -- MATERIAL
					             AND (
					                 CAST(:materialId AS TEXT) IS NULL
					                 OR CAST(:materialId AS TEXT) = ''
					                 OR CAST(:materialId AS TEXT) = ANY(
					                     string_to_array(
					                         replace(
					                             COALESCE(r.material, ''),
					                             ' ',
					                             ''
					                         ),
					                         ','
					                     )
					                 )
					             )
					             -- STRUCTURE TYPE
					             AND (
					                 CAST(:structureType AS TEXT) IS NULL
					                 OR CAST(:structureType AS TEXT) = ''
					                 OR r.structure_type =
					                    CAST(:structureType AS TEXT)
					             )
					             -- STRUCTURE
					             AND (
					                 CAST(:structureId AS INTEGER) IS NULL
					                 OR r.structure_id =
					                    CAST(:structureId AS INTEGER)
					             )
					             -- QUALITY / SAFETY
					             AND (
					                 CAST(:qualityOrSafetyId AS INTEGER) IS NULL
					                 OR CAST(:qualityOrSafetyId AS TEXT) = ANY(
					                     string_to_array(
					                         replace(
					                             COALESCE(r.rfi_description, ''),
					                             ' ',
					                             ''
					                         ),
					                         ','
					                     )
					                 )
					             )
					             -- ROLE ACCESS
					             AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					         ORDER BY p.project_name
					         """, nativeQuery = true)
			List<ProjectFilterDto> getRfiFilterProjects(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("rfiCategory") String rfiCategory,
					@Param("contractId") String contractId, @Param("itemId") Integer itemId, @Param("materialId") String materialId,
					@Param("structureType") String structureType, @Param("structureId") Integer structureId,
					@Param("qualityOrSafetyId") Integer qualityOrSafetyId, @Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			// ============================================================
			// CONTRACT
			// ============================================================
			@Query(value = """
					        SELECT DISTINCT
					            c.contract_id AS contractId,
					            c.contract_short_name AS contractName
					        FROM rfi_data r
					        INNER JOIN contract c
					            ON r.contract_id = c.contract_id
					        WHERE
					            (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					            AND c.contract_short_name IS NOT NULL
					            AND c.contract_short_name <> ''
					            -- PROJECT
					            AND (
					                CAST(:projectId AS TEXT) IS NULL
					                OR CAST(:projectId AS TEXT) = ''
					                OR CAST(r.project_id AS TEXT) =
					                   CAST(:projectId AS TEXT)
					            )
					            -- RFI CATEGORY
					            AND (
					                CAST(:rfiCategory AS TEXT) IS NULL
					                OR CAST(:rfiCategory AS TEXT) = ''
					                OR r.rfi_category::text =
					                   CAST(:rfiCategory AS TEXT)
					            )
					            -- ITEM
					            AND (
					                CAST(:itemId AS INTEGER) IS NULL
					                OR r.item =
					                   CAST(:itemId AS INTEGER)
					            )
					            -- MATERIAL
					            AND (
					                CAST(:materialId AS TEXT) IS NULL
					                OR CAST(:materialId AS TEXT) = ''
					                OR CAST(:materialId AS TEXT) = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.material, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            )
					            -- STRUCTURE TYPE
					            AND (
					                CAST(:structureType AS TEXT) IS NULL
					                OR CAST(:structureType AS TEXT) = ''
					                OR r.structure_type =
					                   CAST(:structureType AS TEXT)
					            )
					            -- STRUCTURE
					            AND (
					                CAST(:structureId AS INTEGER) IS NULL
					                OR r.structure_id =
					                   CAST(:structureId AS INTEGER)
					            )
					            -- QUALITY / SAFETY
					            AND (
					                CAST(:qualityOrSafetyId AS INTEGER) IS NULL
					                OR CAST(:qualityOrSafetyId AS TEXT) = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.rfi_description, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            )
					            -- ROLE ACCESS
					            AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					        ORDER BY c.contract_short_name
					        """, nativeQuery = true)
			List<ContractFilterDto> getRfiFilterContracts(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("rfiCategory") String rfiCategory,
					@Param("projectId") String projectId, @Param("itemId") Integer itemId, @Param("materialId") String materialId,
					@Param("structureType") String structureType, @Param("structureId") Integer structureId,
					@Param("qualityOrSafetyId") Integer qualityOrSafetyId, @Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			// ============================================================
			// STRUCTURE TYPE
			// Applicable for WORK / QUALITY_OR_SAFETY
			// ============================================================
			@Query(value = """
					        SELECT DISTINCT
					            r.structure_type AS structureType
					        FROM rfi_data r
					        WHERE
					            (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					            AND r.structure_type IS NOT NULL
					            AND r.structure_type <> ''
					            -- RFI CATEGORY
					            AND (
					                CAST(:rfiCategory AS TEXT) IS NULL
					                OR CAST(:rfiCategory AS TEXT) = ''
					                OR r.rfi_category::text =
					                   CAST(:rfiCategory AS TEXT)
					            )
					            -- PROJECT
					            AND (
					                CAST(:projectId AS TEXT) IS NULL
					                OR CAST(:projectId AS TEXT) = ''
					                OR CAST(r.project_id AS TEXT) =
					                   CAST(:projectId AS TEXT)
					            )
					            -- CONTRACT
					            AND (
					                CAST(:contractId AS TEXT) IS NULL
					                OR CAST(:contractId AS TEXT) = ''
					                OR CAST(r.contract_id AS TEXT) =
					                   CAST(:contractId AS TEXT)
					            )
					            -- STRUCTURE
					            AND (
					                CAST(:structureId AS INTEGER) IS NULL
					                OR r.structure_id =
					                   CAST(:structureId AS INTEGER)
					            )
					            -- QUALITY / SAFETY
					            AND (
					                CAST(:qualityOrSafetyId AS INTEGER) IS NULL
					                OR CAST(:qualityOrSafetyId AS TEXT) = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.rfi_description, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            )
					            -- ROLE ACCESS
					            AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					        ORDER BY r.structure_type
					        """, nativeQuery = true)
			List<StructureTypeFilterDto> getRfiFilterStructureTypes(@Param("accessType") String accessType,
					@Param("userId") String userId, @Param("contracts") List<String> contracts,
					@Param("rfiCategory") String rfiCategory, @Param("projectId") String projectId,
					@Param("contractId") String contractId, @Param("structureId") Integer structureId,
					@Param("qualityOrSafetyId") Integer qualityOrSafetyId, @Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			// ============================================================
			// STRUCTURE
			// Applicable for WORK / QUALITY_OR_SAFETY
			// ============================================================
			@Query(value = """
					        SELECT DISTINCT
					            s.structure_id AS structureId,
					            s.structure AS structure
					        FROM rfi_data r
					        INNER JOIN structure s
					            ON r.structure_id = s.structure_id
					        WHERE
					            (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					            AND s.structure IS NOT NULL
					            AND s.structure <> ''
					            -- RFI CATEGORY
					            AND (
					                CAST(:rfiCategory AS TEXT) IS NULL
					                OR CAST(:rfiCategory AS TEXT) = ''
					                OR r.rfi_category::text =
					                   CAST(:rfiCategory AS TEXT)
					            )
					            -- PROJECT
					            AND (
					                CAST(:projectId AS TEXT) IS NULL
					                OR CAST(:projectId AS TEXT) = ''
					                OR CAST(r.project_id AS TEXT) =
					                   CAST(:projectId AS TEXT)
					            )
					            -- CONTRACT
					            AND (
					                CAST(:contractId AS TEXT) IS NULL
					                OR CAST(:contractId AS TEXT) = ''
					                OR CAST(r.contract_id AS TEXT) =
					                   CAST(:contractId AS TEXT)
					            )
					            -- STRUCTURE TYPE
					            AND (
					                CAST(:structureType AS TEXT) IS NULL
					                OR CAST(:structureType AS TEXT) = ''
					                OR r.structure_type =
					                   CAST(:structureType AS TEXT)
					            )
					            -- QUALITY / SAFETY
					            AND (
					                CAST(:qualityOrSafetyId AS INTEGER) IS NULL
					                OR CAST(:qualityOrSafetyId AS TEXT) = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.rfi_description, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            )
					            -- ROLE ACCESS
					            AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					        ORDER BY s.structure
					        """, nativeQuery = true)
			List<StructureFilterDto> getRfiFilterStructures(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("rfiCategory") String rfiCategory,
					@Param("projectId") String projectId, @Param("contractId") String contractId,
					@Param("structureType") String structureType, @Param("qualityOrSafetyId") Integer qualityOrSafetyId,
					@Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			@Query(value = """
					            SELECT DISTINCT
					                CAST(it.item_id AS BIGINT) AS itemId,
					                it.item_name AS itemName
					            FROM rfi_data r
					            INNER JOIN inspection_items it
					                ON r.item = it.item_id
					            WHERE
					                (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					                AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					                AND
					                r.item IS NOT NULL
					                AND r.rfi_category::text = 'MATERIAL'
					                -- PROJECT
					                AND (
					                    NULLIF(CAST(:projectId AS TEXT), '') IS NULL
					                    OR CAST(r.project_id AS TEXT) =
					                       NULLIF(CAST(:projectId AS TEXT), '')
					                )
					                -- CONTRACT
					                AND (
					                    NULLIF(CAST(:contractId AS TEXT), '') IS NULL
					                    OR CAST(r.contract_id AS TEXT) =
					                       NULLIF(CAST(:contractId AS TEXT), '')
					                )
					                -- RFI CATEGORY
					                AND (
					                    NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
					                    OR r.rfi_category::text =
					                       NULLIF(CAST(:rfiCategory AS TEXT), '')
					                )
					                -- MATERIAL
					                AND (
					                    NULLIF(CAST(:materialId AS TEXT), '') IS NULL
					                    OR NULLIF(CAST(:materialId AS TEXT), '') = ANY(
					                        string_to_array(
					                            replace(
					                                COALESCE(r.material, ''),
					                                ' ',
					                                ''
					                            ),
					                            ','
					                        )
					                    )
					                )
					                -- ROLE ACCESS
					                AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					            ORDER BY itemName
					            """, nativeQuery = true)
			List<ItemFilterDto> getRfiFilterItems(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("rfiCategory") String rfiCategory,
					@Param("projectId") String projectId, @Param("contractId") String contractId,
					@Param("materialId") String materialId, @Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			@Query(value = """
					            SELECT DISTINCT
					                isc.insp_sub_category_id AS materialId,
					                isc.sub_category AS materialName
					            FROM rfi_data r
					            INNER JOIN inspection_sub_category isc
					                ON isc.insp_sub_category_id::text = ANY(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.material, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                )
					            WHERE
					                (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					                AND r.material IS NOT NULL
					                AND r.material <> ''
					                AND r.rfi_category::text = 'MATERIAL'
					                -- PROJECT
					                AND (
					                    CAST(:projectId AS TEXT) IS NULL
					                    OR CAST(:projectId AS TEXT) = ''
					                    OR CAST(r.project_id AS TEXT) =
					                       CAST(:projectId AS TEXT)
					                )
					                -- CONTRACT
					                AND (
					                    CAST(:contractId AS TEXT) IS NULL
					                    OR CAST(:contractId AS TEXT) = ''
					                    OR CAST(r.contract_id AS TEXT) =
					                       CAST(:contractId AS TEXT)
					                )
					                -- RFI CATEGORY
					                AND (
					                    CAST(:rfiCategory AS TEXT) IS NULL
					                    OR CAST(:rfiCategory AS TEXT) = ''
					                    OR r.rfi_category::text =
					                       CAST(:rfiCategory AS TEXT)
					                )
					                -- ITEM
					                AND (
					                    CAST(:itemId AS INTEGER) IS NULL
					                    OR r.item =
					                       CAST(:itemId AS INTEGER)
					                )
					                -- ROLE ACCESS
					                AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					            ORDER BY isc.sub_category
					            """, nativeQuery = true)
			List<MaterialFilterDto> getRfiFilterMaterials(@Param("accessType") String accessType, @Param("userId") String userId,
					@Param("contracts") List<String> contracts, @Param("rfiCategory") String rfiCategory,
					@Param("projectId") String projectId, @Param("contractId") String contractId, @Param("itemId") Integer itemId,
					@Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);
			
			@Query(value = """
					            SELECT DISTINCT
					                rd.id AS id,
					                INITCAP(
					                    LOWER(
					                        TRIM(rd.rfi_description)
					                    )
					                ) AS description
					            FROM rfi_data r
					            CROSS JOIN LATERAL (
					                SELECT TRIM(description_id) AS description_id
					                FROM unnest(
					                    string_to_array(
					                        replace(
					                            COALESCE(r.rfi_description, ''),
					                            ' ',
					                            ''
					                        ),
					                        ','
					                    )
					                ) AS description_id
					            ) selected_description
					            INNER JOIN rfi_description rd
					                ON rd.id::text =
					                   selected_description.description_id
					            WHERE
					                LOWER(TRIM(rd.rfi_description)) IN (
					                    'quality',
					                    'safety'
					                )
					                AND (
					                    r.status IS NULL
					                    OR (r.status IS NULL OR r.status NOT IN ('INSPECTION_DONE', 'CANCELED', 'CANCELLED', 'DELETED', 'VALIDATION_PENDING', 'REJECTED'))
					        AND (r.is_deleted IS NULL OR r.is_deleted = FALSE)
					                )
					                -- RFI CATEGORY
					                AND (
					                    NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
					                    OR r.rfi_category::text =
					                       NULLIF(CAST(:rfiCategory AS TEXT), '')
					                )
					                -- PROJECT
					                AND (
					                    NULLIF(CAST(:projectId AS TEXT), '') IS NULL
					                    OR CAST(r.project_id AS TEXT) =
					                       NULLIF(CAST(:projectId AS TEXT), '')
					                )
					                -- CONTRACT
					                AND (
					                    NULLIF(CAST(:contractId AS TEXT), '') IS NULL
					                    OR CAST(r.contract_id AS TEXT) =
					                       NULLIF(CAST(:contractId AS TEXT), '')
					                )
					                -- STRUCTURE TYPE
					                AND (
					                    NULLIF(CAST(:structureType AS TEXT), '') IS NULL
					                    OR r.structure_type =
					                       NULLIF(CAST(:structureType AS TEXT), '')
					                )
					                -- STRUCTURE
					                AND (
					                    CAST(:structureId AS INTEGER) IS NULL
					                    OR r.structure_id =
					                       CAST(:structureId AS INTEGER)
					                )
					                -- ROLE ACCESS
					                AND (
					:accessType = 'ADMIN'
					OR (
					:accessType = 'DATA_ADMIN'
					AND CAST(r.contract_id AS TEXT) IN (:contracts)
					)
					OR (
					:accessType = 'PERMISSION'
					AND EXISTS (
					    SELECT 1
					    FROM user_permissions up
					    WHERE up.user_id = :userId
					      AND UPPER(TRIM(up.module_name)) = 'RFI'
					      AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
					      AND (
					          (up.can_create = TRUE AND (
					              r.created_by_user_id = :userId
					              OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
					          ))
					          OR (up.can_inspect = TRUE AND
					              LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId))
					          OR (up.can_verify = TRUE AND :userId = ANY(
					              string_to_array(REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''), ',')
					          ))
					      )
					)
					)
					)
					            /*
					             * ==========================
					             * FILTER STATUS
					             * ==========================
					             */
					            AND (
					                CAST(:filterStatus AS TEXT) IS NULL
					                OR CAST(:filterStatus AS TEXT) = ''
					                OR r.status = ANY(
					                    string_to_array(
					                        REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
					                        ','
					                    )
					                )
					            )
					            AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
					            ORDER BY description
					            """, nativeQuery = true)
			List<QualitySafetyFilterDto> getRfiFilterQualitySafety(@Param("accessType") String accessType,
					@Param("userId") String userId, @Param("contracts") List<String> contracts,
					@Param("projectId") String projectId, @Param("contractId") String contractId,
					@Param("structureType") String structureType, @Param("structureId") Integer structureId,
					@Param("rfiCategory") String rfiCategory, @Param("filterStatus") String filterStatus,
					@Param("rfiId") Long rfiId);		
    
    
					
				
	

	
	@Query(value = """
	        SELECT 
	            u.user_id AS userId,
	            u.user_name AS userName
	        FROM user_permissions up
	        LEFT JOIN "user" u ON u.user_id = up.user_id
	        WHERE up.permission_type = 'work'
	          AND up.can_inspect = true
	        """, nativeQuery = true)
	    List<ContractInfoProjection> getContractorRepresentatives();	
	
	@Query("""
		   select r 
		    FROM RFI r
		    WHERE (r.isDeleted IS NULL OR r.isDeleted = false)
		      AND r.rfiCategory = :category
		""")
		List<RFI> findAllActiveByCategory(
		        @Param("category") RfiCategory category
		);
	
	
	
	
	
	
	

@Query(value = """
    SELECT
        r.id AS id,
        r.rfi_id AS rfiId,
        r.rfi_category::text AS rfiCategory,
        p.project_name AS projectName,
        it.item_name AS item,
        material_data.sub_category AS material,
        r.location AS location,
        r.batch_lot_no AS batchLotNo,
        s.structure AS structure,
        r.structure_type AS structureType,
        COALESCE(element_data.element_names, r.element) AS element,
        rep.user_name AS nameOfRepresentative,
        assigned.assigned_names AS assignedPersonClient,
        c.contract_short_name AS contractName,

        TO_CHAR(
            r.date_of_submission, 'DD-MM-YYYY'
        ) AS dateOfSubmission,

        TO_CHAR(
            r.date_of_inspection, 'DD-MM-YYYY'
        ) AS dateOfInspection,

        TO_CHAR(
            r.time_of_inspection, 'HH24:MI'
        ) AS timeOfInspection,

        TO_CHAR(
            r.contractor_submitted_on, 'DD-MM-YYYY HH24:MI'
        ) AS contractorSubmittedOn,

        r.status AS rfiStatus

    FROM rfi_data r

    LEFT JOIN project p
        ON r.project_id = p.project_id

    LEFT JOIN contract c
        ON r.contract_id = c.contract_id

    LEFT JOIN structure s
        ON r.structure_id = s.structure_id

    LEFT JOIN inspection_items it
        ON r.item = it.item_id

    LEFT JOIN "user" rep
        ON rep.user_id = r.user_id_of_representative

    LEFT JOIN LATERAL (
        SELECT
            STRING_AGG(
                iscat.sub_category,
                ', ' ORDER BY iscat.sub_category
            ) AS sub_category
        FROM inspection_sub_category iscat
        WHERE iscat.insp_sub_category_id = ANY(
            string_to_array(
                REPLACE(COALESCE(r.material, ''), ' ', ''),
                ','
            )::BIGINT[]
        )
    ) material_data ON TRUE
    
        -- saved element ids -> element names from p6_activities
    LEFT JOIN LATERAL (
        SELECT
            STRING_AGG(
                DISTINCT pa.component_id,
                ', ' ORDER BY pa.component_id
            ) AS element_names
        FROM p6_activities pa
        WHERE CAST(pa.p6_activity_id AS TEXT) = ANY(
            string_to_array(
                REPLACE(COALESCE(r.element, ''), ' ', ''),
                ','
            )
        )
    ) element_data ON TRUE

    LEFT JOIN LATERAL (
        SELECT
            STRING_AGG(
                u.user_name,
                ', ' ORDER BY u.user_name
            ) AS assigned_names
        FROM "user" u
        WHERE u.user_id = ANY(
            string_to_array(
                REPLACE(
                    COALESCE(r.assigned_person_userid, ''),
                    ' ',
                    ''
                ),
                ','
            )
        )
    ) assigned ON TRUE

    LEFT JOIN LATERAL (
        SELECT
            d.inspection_date,
            d.time_of_inspection
        FROM rfi_inspection_details d
        WHERE d.rfi_id_fk = r.id
          AND d.uploaded_by <> 'Engg'
        ORDER BY d.id DESC
        LIMIT 1
    ) ico ON TRUE

    WHERE

        -- ================================================
        -- CATEGORY FILTER
        -- ================================================

        r.rfi_category = CAST(:category AS rfi_category_enum)

        -- ================================================
        -- EXCLUDE DELETED RFIs
        -- ================================================

        AND r.status <> 'DELETED'

        -- ================================================
        -- ACCESS CONTROL
        -- ================================================

        AND (
            -- ADMIN: IT Admin / Super User
            :accessType = 'ADMIN'

            OR

            -- DATA_ADMIN: assigned contracts only
            (
                :accessType = 'DATA_ADMIN'
                AND r.contract_id IN (:contracts)
            )

            OR

            -- PERMISSION: normal users
            (
                :accessType = 'PERMISSION'

                AND EXISTS (
                    SELECT 1
                    FROM user_permissions up
                    WHERE up.user_id = :userId
                      AND UPPER(up.module_name) = 'RFI'

                      -- Permission must match the RFI category.
                      AND UPPER(up.permission_type) =
                          UPPER(r.rfi_category::text)

                      AND (
                          -- ==================================
                          -- CREATE
                          -- ==================================
                          (
                              up.can_create = TRUE
                              AND (
                                  r.created_by_user_id = :userId

                                  OR LOWER(
                                      COALESCE(
                                          r.user_id_of_representative,
                                          ''
                                      )
                                  ) = LOWER(:userId)
                              )
                          )

                          OR

                          -- ==================================
                          -- INSPECT
                          -- ==================================
                          (
                              up.can_inspect = TRUE
                              AND LOWER(
                                  COALESCE(
                                      r.user_id_of_representative,
                                      ''
                                  )
                              ) = LOWER(:userId)
                          )

                          OR

                          -- ==================================
                          -- VERIFY
                          -- ==================================
                          (
                              up.can_verify = TRUE
                              AND :userId = ANY(
                                  string_to_array(
                                      REPLACE(
                                          COALESCE(
                                              r.assigned_person_userid,
                                              ''
                                          ),
                                          ' ',
                                          ''
                                      ),
                                      ','
                                  )
                              )
                          )

                          OR

                          -- ==================================
                          -- VALIDATE
                          -- ==================================
                          (
                              up.can_validate = TRUE
                              AND r.dy_hod_user_id = :userId
                          )

                          OR

                          -- ==================================
                          -- VIEW
                          --
                          -- IMPORTANT:
                          -- User can view ALL RFIs belonging
                          -- to their assigned contracts.
                          --
                          -- No creator, representative,
                          -- engineer, or DyHOD assignment
                          -- restriction is applied here.
                          -- ==================================
                          (
                              :canView = TRUE
                              AND up.can_view = TRUE
                              AND r.contract_id IN (:contracts)
                          )
                      )
                )
            )
        )

    ORDER BY r.id DESC

    """, nativeQuery = true)
List<RfiListRfiCategoryBased> findRfiCategoryBasedList(

        @Param("category")
        String category,

        @Param("userId")
        String userId,

        @Param("accessType")
        String accessType,

        @Param("contracts")
        List<String> contracts,

        @Param("canCreate")
        boolean canCreate,

        @Param("canInspect")
        boolean canInspect,

        @Param("canVerify")
        boolean canVerify,

        @Param("canValidate")
        boolean canValidate,

        @Param("canView")
        boolean canView
);

	
	
	
	
	
	
	
	
	
	
	
	
	
	
					@Query(value = """
						    SELECT
				
						        COALESCE(
						            BOOL_OR(up.can_create),
						            FALSE
						        ) AS canCreate,
				
						        COALESCE(
						            BOOL_OR(up.can_inspect),
						            FALSE
						        ) AS canInspect,
				
						        COALESCE(
						            BOOL_OR(up.can_verify),
						            FALSE
						        ) AS canVerify,
				
						        COALESCE(
						            BOOL_OR(up.can_validate),
						            FALSE
						        ) AS canValidate,
				
						        COALESCE(
						            BOOL_OR(up.can_view),
						            FALSE
						        ) AS canView
				
						    FROM user_permissions up
				
						    WHERE up.user_id = :userId
				
						      AND UPPER(up.module_name) = 'RFI'
				
						      AND UPPER(up.permission_type) =
						          CASE
				
						              WHEN UPPER(:category) = 'MATERIAL'
						                  THEN 'MATERIAL'
				
						              WHEN UPPER(:category) = 'WORK'
						                  THEN 'WORK'
				
						              WHEN UPPER(:category) = 'QUALITY_OR_SAFETY'
						                  THEN 'QUALITY_OR_SAFETY'
				
						          END
				
						    """, nativeQuery = true)
						RfiCategoryPermissionDto findRfiCategoryPermission(
				
						        @Param("userId")
						        String userId,
				
						        @Param("category")
						        String category
						);
					
	
	
	
	
	
	
	
	
	

    Optional<RFI> findByIdAndRfiCategory(Long id, RfiCategory category);
    
    
    @Query(value = "SELECT DISTINCT a.task_code FROM p6_activities a " +
            "LEFT JOIN structure s ON s.structure_id = a.structure_id_fk " +
            "WHERE a.contract_id_fk = :contractId AND structure_type_fk = :structureType " +
            "AND structure_id = :structure AND component = :component",
            nativeQuery = true)
    List<String> findTaskCodeUptoComponent(
            @Param("contractId") String contractId,
            @Param("structureType") String structureType,
            @Param("structure") Integer structure,
            @Param("component") String component);
    
    
		    @Query(value = "SELECT DISTINCT a.task_code " +
		            "FROM p6_activities a " +
		            "WHERE a.p6_activity_id = :id " +
		            "AND a.task_code IS NOT NULL " +
		            "AND TRIM(a.task_code) <> ''",
		    nativeQuery = true)
		List<String> findTaskCodeByActivityId(@Param("id") Integer id);
		    
		    
		    @Query(value =
		    	    "SELECT COALESCE(MAX(CAST(SPLIT_PART(rfi_id, '_', 3) AS INTEGER)), 0) " +
		    	    "FROM rfi_data " +
		    	    "WHERE SPLIT_PART(rfi_id, '_', 1) = :contractId " +
		    	    "AND SPLIT_PART(rfi_id, '_', 2) = :structure",
		    	    nativeQuery = true)
		    	Integer findMaxRfiNumber(
		    	    @Param("contractId") String contractId,
		    	    @Param("structure") String structure
		    	);
		    
		    

		    @Query(value =
		        "SELECT DISTINCT p6_activity_id " +
		        "FROM p6_activities " +
		        "WHERE contract_id_fk = :contractId " +
		        "AND LOWER(TRIM(component)) = LOWER(TRIM(:component)) " +
		        "AND LOWER(TRIM(component_id)) = LOWER(TRIM(:element)) " +
		        "AND structure_id_fk = :structureId " +
		        "ORDER BY p6_activity_id",
		        nativeQuery = true)
		    List<Integer> findWorkActivityIds(
		        @Param("contractId") String contractId,
		        @Param("component") String component,
		        @Param("element") String element,
		        @Param("structureId") Integer structureId
		    );

    @Query(value = "SELECT DISTINCT a.task_code FROM p6_activities a " +
            "LEFT JOIN structure s ON s.structure_id = a.structure_id_fk " +
            "WHERE a.contract_id_fk = :contractId AND structure_type_fk = :structureType " +
            "AND structure_id = :structure",
            nativeQuery = true)
    List<String> findTaskCodeUptoStructure(
            @Param("contractId") String contractId,
            @Param("structureType") String structureType,
            @Param("structure") Integer structure);

 @Query(value = "SELECT rfi_id FROM rfi_data WHERE rfi_id LIKE :pattern", nativeQuery = true)
 List<String> findRfiIdsMatching(@Param("pattern") String pattern);
 
 @Query(value = "SELECT DISTINCT activity_name FROM vw_execution_stripchart_overview WHERE structure_type = :structureType",
	        nativeQuery = true)
	List<String> findActivityNamesByStructureType(@Param("structureType") String structureType);
 @Query(value = "SELECT DISTINCT item_code AS itemCode, item_name AS itemName, item_id AS itemId " +
	        "FROM inspection_items ORDER BY item_name",
	        nativeQuery = true)
	List<InspectionItemProjection> findAllItems();
 
 @Query(value = "SELECT activity_name AS activityName, unit, " +
	        "ROUND(COALESCE(SUM(scope), 0)::numeric, 2) AS scope, " +
	        "ROUND(COALESCE(SUM(completed), 0)::numeric, 2) AS completed " +
	        "FROM vw_execution_stripchart_overview " +
	        "WHERE structure_type = :structureType " +
	        "AND activity_name = CONCAT('Layer ', CAST(:layer AS text)) " +
	        "AND from_chainage >= :fromChainage " +
	        "AND to_chainage <= :toChainage " +
	        "GROUP BY activity_name, unit",
	        nativeQuery = true)
	List<Object[]> findScopeAndCompletedForChainage(
	        @Param("structureType") String structureType,
	        @Param("layer") Integer layer,
	        @Param("fromChainage") Double fromChainage,
	        @Param("toChainage") Double toChainage);
	
	
	
//	@Query(value =
//	        "SELECT DISTINCT " +
//	        "    isc.insp_sub_category_id AS subCategoryId, " +
//	        "    isc.sub_category AS subCategoryName " +
//	        "FROM inspection_sub_category isc " +
//	        "INNER JOIN inspection_category ic " +
//	        "    ON ic.insp_category_id = isc.category_id_fk " +
//	        "WHERE LOWER(TRIM(ic.category)) = LOWER('Materials check') " +
//	        "ORDER BY isc.sub_category",
//	        nativeQuery = true)
//	List<InspectionSubCategoryProjection> findAllMaterials();
	
	
	@Query(value = """
		    SELECT
		        mm.material_code AS subCategoryId,
		        mm.material_name AS subCategoryName
		    FROM material_master mm
		    ORDER BY mm.material_name
		    """, nativeQuery = true)
		List<InspectionSubCategoryProjection> findAllMaterials();
	
 

 @Query(value = "SELECT insp_sub_category_id AS subCategoryId, sub_category AS subCategoryName " +
	        "FROM inspection_sub_category " +
	        "WHERE item_id_fk = :itemId " +
	        "AND category_id_fk = (SELECT insp_category_id FROM inspection_category WHERE category = 'Materials check')",
	        nativeQuery = true)
	List<InspectionSubCategoryProjection> findMaterialsByItemId(@Param("itemId") Integer itemId);
 
 @Query(value = "SELECT insp_type_id AS inspTypeId, type AS type FROM inspection_type ORDER BY type",
	        nativeQuery = true)
	List<InspectionTypeProjection> findAllInspectionTypes();
 @Query(value = "SELECT insp_sub_category_id AS subCategoryId, sub_category AS subCategoryName " +
	        "FROM inspection_sub_category WHERE insp_sub_category_id IN :ids",
	        nativeQuery = true)
	List<InspectionSubCategoryProjection> findMaterialsByIds(@Param("ids") List<Integer> ids);
 
 @Query("SELECT r FROM RFI r LEFT JOIN FETCH r.worksRfiActivities WHERE r.id = :id AND r.rfiCategory = :category")
 Optional<RFI> findByIdAndRfiCategoryWithActivities(@Param("id") Long id, @Param("category") RfiCategory category);
 
 
 @Query(value =
	        "SELECT DISTINCT u.user_id, u.user_name, d.department_name " +
	        "FROM user_permissions up " +
	        "INNER JOIN \"user\" u " +
	        "    ON u.user_id = up.user_id " +
	        "LEFT JOIN department d " +
	        "    ON d.department = u.department_fk " +
	        "INNER JOIN contract_executive ce " +
	        "    ON ce.executive_user_id_fk = u.user_id " +
	        "WHERE up.module_name = 'RFI' " +
	        "  AND up.can_verify = TRUE " +
	        "  AND LOWER(up.permission_type) = LOWER(:permissionType) " +
	        "  AND ce.contract_id_fk = :contractId " +
	        "ORDER BY u.user_name",
	        nativeQuery = true)
	List<Object[]> findRfiVerifyingEngineers(
	        @Param("permissionType") String permissionType,
	        @Param("contractId") String contractId
	);
	

	
	@Query(value = """
		    SELECT
		        isc.sub_category AS material,
		        CAST(m.inspection_quantity AS TEXT) AS inspectionQuantity
		    FROM materials_rfi m
		    JOIN inspection_sub_category isc
		        ON m.material_name = isc.insp_sub_category_id
		    WHERE m.rfi_id_fk = :rfiId
		    """, nativeQuery = true)
		List<MaterialInspectionDetailsDTO> findMaterialInspectionDetails(
		        @Param("rfiId") Long rfiId
		);
	
	
	
	@Query(value = """
		    SELECT
		        a.p6_activity_name AS activityName,
		        w.unit AS unit,
		        CAST(w.scope AS TEXT) AS scope,
		        CAST(w.completed_till_date AS TEXT) AS completedTillDate,
		        CAST(w.inspection_qty AS TEXT) AS inspectionQuantity
		    FROM works_rfi_activities w
		    LEFT JOIN p6_activities a
		        ON w.activity = a.p6_activity_id
		    WHERE w.rfi_id_fk = :rfiId
		    """, nativeQuery = true)
		List<WorkInspectionDetailsDTO> findWorkInspectionDetails(
		        @Param("rfiId") Long rfiId
		);
	
	
	@Modifying
	@Transactional
	@Query("""
	    UPDATE RFI r
	    SET r.txn_id = :txnId,
	        r.eStatus = :eSignStatus,
	        r.eSignedFilePath = :eSignedFilePath
	    WHERE r.id = :rfiId
	""")
	int updateTxnIdAndESignDetails(
	        @Param("rfiId") Long rfiId,
	        @Param("txnId") String txnId,
	        @Param("eSignStatus") ESignStatus eSignStatus,
	        @Param("eSignedFilePath") String eSignedFilePath
	);
	
	
    @Query(value = """
            SELECT
                CASE
                    WHEN can_inspect = TRUE THEN 'CONTRACTOR'
                    WHEN can_verify = TRUE THEN 'ENGINEER'
                    ELSE 'NO_ACCESS'
                END
            FROM dbo.user_permissions
            WHERE user_id = :userId
              AND LOWER(module_name) = 'rfi'
              AND LOWER(permission_type) = LOWER(:permissionType)
              AND (can_inspect = TRUE OR can_verify = TRUE)
            LIMIT 1
            """, nativeQuery = true)
        String getInspectionAccess(
                @Param("userId") String userId,
                @Param("permissionType") String permissionType
        );
    
    
    
    

    
    
 // Bulk RFI Submit for RFI Required = NO

    @Query(value = """
                SELECT r.id
        FROM rfi_data r
        JOIN rfi_inspection_details i
            ON i.rfi_id_fk = r.id
        WHERE UPPER(TRIM(r.rfi_required)) = 'NO'
          AND r.status IN ('AE_INSP_PENDING', 'AE_INSP_ONGOING')
          AND i.inspection_status IS NOT NULL
          AND EXISTS (
              SELECT 1
              FROM measurements m
              WHERE m.rfi_id_fk = r.id
                AND m.total_qty IS NOT NULL
          )
        ORDER BY r.id
        LIMIT 50
        """, nativeQuery = true)
    List<Long> findNoRfiRequiredPendingIds();
    
    @Modifying
    @Query(value = """
        UPDATE rfi_data
        SET
            status = 'INSPECTION_DONE',
            e_signed_file_path = :fileName,
            e_sign_status = 'ENGG_SUCCESS',
            txn_id = :txnId,
            engineer_submitted_on = CURRENT_TIMESTAMP
        WHERE id = :rfiId
          AND UPPER(TRIM(rfi_required)) = 'NO'
          AND status = 'AE_INSP_PENDING'
        """, nativeQuery = true)
    int markNoRfiInspectionDone(
            @Param("rfiId") Long rfiId,
            @Param("fileName") String fileName,
            @Param("txnId") String txnId
    );
    
    
    @Modifying
    @Query(value = """
        UPDATE rfi_inspection_details
        SET work_status = 1
        WHERE id = (
            SELECT id
            FROM rfi_inspection_details
            WHERE rfi_id_fk = :rfiId
              AND UPPER(TRIM(uploaded_by)) = 'ENGG'
            ORDER BY id DESC
            LIMIT 1
        )
        """, nativeQuery = true)
    int updateEngineerWorkStatus(
            @Param("rfiId") Long rfiId
    );
    
    
    

			@Query(value = """
			    SELECT
			        COALESCE(BOOL_OR(up.can_create), FALSE) AS canCreate,
			        COALESCE(BOOL_OR(up.can_inspect), FALSE) AS canInspect,
			        COALESCE(BOOL_OR(up.can_verify), FALSE) AS canVerify,
			        COALESCE(BOOL_OR(up.can_validate), FALSE) AS canValidate,
			        COALESCE(BOOL_OR(up.can_view), FALSE) AS canView
			    FROM user_permissions up
			    WHERE up.user_id = :userId
			      AND UPPER(up.module_name) = 'RFI'
			      AND UPPER(up.permission_type) IN (
			          'WORK',
			          'MATERIAL',
			          'QUALITY_OR_SAFETY'
			      )
			    """, nativeQuery = true)
			RfiCategoryPermissionDto findInspectionPagePermissions(
			        @Param("userId") String userId
);

    
			@Query(value =
			        "SELECT DISTINCT u.user_id, u.user_name " +
			        "FROM user_permissions up " +
			        "INNER JOIN \"user\" u " +
			        "    ON u.user_id = up.user_id " +
			        "INNER JOIN contract_executive ce " +
			        "    ON ce.executive_user_id_fk = u.user_id " +
			        "WHERE LOWER(up.permission_type) = 'work' " +
			        "  AND up.can_inspect = TRUE " +
			        "  AND ce.contract_id_fk = :contractId " +
			        "ORDER BY u.user_name",
			        nativeQuery = true)
			List<Object[]> findWorkInspectionRepresentatives(
			        @Param("contractId") String contractId
			);


			@Query(value =
			        "SELECT DISTINCT u.user_id, u.user_name " +
			        "FROM user_permissions up " +
			        "INNER JOIN \"user\" u " +
			        "    ON u.user_id = up.user_id " +
			        "INNER JOIN contract_executive ce " +
			        "    ON ce.executive_user_id_fk = u.user_id " +
			        "WHERE LOWER(up.permission_type) = 'material' " +
			        "  AND up.can_inspect = TRUE " +
			        "  AND ce.contract_id_fk = :contractId " +
			        "ORDER BY u.user_name",
			        nativeQuery = true)
			List<Object[]> findMaterialInspectionRepresentatives(
			        @Param("contractId") String contractId
			);


			@Query(value =
			        "SELECT DISTINCT u.user_id, u.user_name " +
			        "FROM user_permissions up " +
			        "INNER JOIN \"user\" u " +
			        "    ON u.user_id = up.user_id " +
			        "INNER JOIN contract_executive ce " +
			        "    ON ce.executive_user_id_fk = u.user_id " +
			        "WHERE LOWER(up.permission_type) = 'quality_or_safety' " +
			        "  AND up.can_inspect = TRUE " +
			        "  AND ce.contract_id_fk = :contractId " +
			        "ORDER BY u.user_name",
			        nativeQuery = true)
			List<Object[]> findQualityOrSafetyInspectionRepresentatives(
			        @Param("contractId") String contractId
			);
			
			
			
			/* RFI EXPORT SUMMARY REPORT QUERIES - START */

			@Query(value = """
			        SELECT r.id AS "id",
			          COALESCE(r.rfi_id::text, r.id::text) AS "rfiNo",
			          p.project_id::text AS "projectId", p.project_name AS "projectName",
			          c.contract_id::text AS "contractId", c.contract_short_name AS "contractName",
			          r.rfi_category::text AS "rfiCategory",
			            CASE
						    WHEN UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
						         AND r.status = 'INSPECTION_DONE'
						        THEN 'APPROVED'

						    WHEN (
						        UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
						        AND r.status = 'INSPECTION_DONE'
						    )
						    OR r.status = 'REJECTED'
						        THEN 'REJECTED'

						    ELSE r.status
						END AS "rfiStatus",
			          TO_CHAR(r.date_of_submission, 'DD-MM-YYYY') AS "dateOfSubmission",
			          TO_CHAR(r.contractor_submitted_on, 'DD-MM-YYYY') AS "dateOfInspection",

			          -- Activity: WORK only
			          CASE
			              WHEN UPPER(TRIM(r.rfi_category::text)) = 'WORK'
			                  THEN COALESCE(activity_data.activity, '')
			              ELSE ''
			          END AS "activityDetails",

			          COALESCE(material_data.sub_category, '') AS "materials",

			          -- Structure Type: WORK and QUALITY_OR_SAFETY
			          CASE
			              WHEN UPPER(TRIM(r.rfi_category::text)) IN ('WORK', 'QUALITY_OR_SAFETY')
			                  THEN COALESCE(NULLIF(BTRIM(s.structure_type_fk), ''),
			                                NULLIF(BTRIM(r.structure_type::text), ''),
			                                '')
			              ELSE ''
			          END AS "structureType",

			          -- Structure: WORK and QUALITY_OR_SAFETY
			          -- (rfi_data.structure may hold an id for WORK, so only use it as a fallback when it is not numeric)
			          CASE
			              WHEN UPPER(TRIM(r.rfi_category::text)) IN ('WORK', 'QUALITY_OR_SAFETY')
			                  THEN COALESCE(NULLIF(BTRIM(s.structure_name), ''),
			                                CASE WHEN BTRIM(COALESCE(r.structure::text, '')) ~ '^[0-9]+$'
			                                     THEN NULL
			                                     ELSE NULLIF(BTRIM(r.structure::text), '')
			                                END,
			                                '')
			              ELSE ''
			          END AS "structure",

			          -- Component: WORK only
			          CASE
			              WHEN UPPER(TRIM(r.rfi_category::text)) = 'WORK'
			                  THEN COALESCE(comp_data.component_names, '')
			              ELSE ''
			          END AS "component",

			          -- Element: WORK only
			          CASE
			              WHEN UPPER(TRIM(r.rfi_category::text)) = 'WORK'
			                  THEN COALESCE(elem_data.element_names, '')
			              ELSE ''
			          END AS "element",

			          COALESCE(descs.description_details, r.rfi_description::text, '') AS "rfiDescription",
			          COALESCE(r.chainage_from, s.from_chainage::text) AS "chainageFrom",
			          COALESCE(r.chainage_to, s.to_chainage::text) AS "chainageTo",
			          COALESCE(NULLIF(BTRIM(r.created_by::text), ''), '') AS "raisedBy",
			          CASE
			              WHEN UPPER(TRIM(r.rfi_required::text)) = 'NO'
			                  THEN r.created_by::text
			              ELSE insp.inspected_by
			          END AS "inspectedBy",
			          COALESCE(insp.verified_by, '') AS "verifiedBy",
			          val.pm AS "validatedByPM", val.tl AS "validatedByTL",
			          val.sse AS "validatedBySSE", val.axen AS "validatedByAXEN",
			          val.dy_ce AS "validatedByDyCE"
			        FROM rfi_data r
			        LEFT JOIN structure s ON r.structure_id = s.structure_id
			        LEFT JOIN contract c ON c.contract_id = r.contract_id
			        LEFT JOIN project p ON c.project_id_fk = p.project_id
			        LEFT JOIN LATERAL (
			          SELECT STRING_AGG(DISTINCT pa.p6_activity_name, ', ' ORDER BY pa.p6_activity_name) AS activity
			          FROM UNNEST(STRING_TO_ARRAY(REPLACE(COALESCE(r.activity::text, ''), ' ', ''), ',')) a(value)
			          JOIN p6_activities pa ON pa.p6_activity_id::text = BTRIM(a.value)
			        ) activity_data ON TRUE

			        -- Component names (rfi_data.component holds comma separated keys; resolve to names, fall back to the stored text)
			        LEFT JOIN LATERAL (
			          SELECT STRING_AGG(DISTINCT COALESCE(NULLIF(BTRIM(pa.component::text), ''), BTRIM(cv.value)),
			                            ', ') AS component_names
			          FROM UNNEST(STRING_TO_ARRAY(COALESCE(r.component::text, ''), ',')) cv(value)
			          LEFT JOIN p6_activities pa ON pa.p6_activity_id::text = BTRIM(cv.value)
			          WHERE BTRIM(cv.value) <> ''
			        ) comp_data ON TRUE

			        -- Element names (rfi_data.element holds comma separated keys; resolve to names, fall back to the stored text)
			        LEFT JOIN LATERAL (
			          SELECT STRING_AGG(DISTINCT COALESCE(NULLIF(BTRIM(pa.component_id::text), ''), BTRIM(ev.value)),
			                            ', ') AS element_names
			          FROM UNNEST(STRING_TO_ARRAY(COALESCE(r.element::text, ''), ',')) ev(value)
			          LEFT JOIN p6_activities pa ON pa.p6_activity_id::text = BTRIM(ev.value)
			          WHERE BTRIM(ev.value) <> ''
			        ) elem_data ON TRUE

			        LEFT JOIN LATERAL (
			          SELECT STRING_AGG(DISTINCT rd.rfi_description, ', ' ORDER BY rd.rfi_description) AS description_details
			          FROM UNNEST(STRING_TO_ARRAY(COALESCE(r.rfi_description::text, ''), ',')) d(value)
			          JOIN rfi_description rd ON rd.id::text = BTRIM(d.value)
			        ) descs ON TRUE
			        LEFT JOIN LATERAL (
			          SELECT
			            STRING_AGG(DISTINCT COALESCE(cu.user_name, i.submitted_by::text), ', ')
			              FILTER (WHERE UPPER(TRIM(i.uploaded_by::text)) = 'CON') AS inspected_by,
			            STRING_AGG(DISTINCT COALESCE(eu.user_name, i.submitted_by::text), ', ')
			              FILTER (WHERE UPPER(TRIM(i.uploaded_by::text)) = 'ENGG') AS verified_by
			          FROM rfi_inspection_details i
			          LEFT JOIN "user" cu ON cu.user_id::text = i.submitted_by::text
			            AND UPPER(TRIM(i.uploaded_by::text)) = 'CON'
			          LEFT JOIN "user" eu ON eu.user_id::text = i.submitted_by::text
			            AND UPPER(TRIM(i.uploaded_by::text)) = 'ENGG'
			          WHERE i.rfi_id_fk = r.id
			        ) insp ON TRUE
			        LEFT JOIN LATERAL (
			          SELECT
			            MAX(rv.validated_by_user_name) FILTER (WHERE UPPER(TRIM(rv.validation_type)) = 'PM') AS pm,
			            MAX(rv.validated_by_user_name) FILTER (WHERE UPPER(TRIM(rv.validation_type)) = 'TL') AS tl,
			            MAX(rv.validated_by_user_name) FILTER (WHERE UPPER(TRIM(rv.validation_type)) = 'SSE') AS sse,
			            MAX(rv.validated_by_user_name) FILTER (WHERE UPPER(TRIM(rv.validation_type)) = 'AXEN') AS axen,
			            MAX(rv.validated_by_user_name) FILTER (WHERE UPPER(TRIM(rv.validation_type)) IN ('DY. CE','DY_CE')) AS dy_ce
			          FROM rfi_validation rv
			          WHERE rv.rfi_id_fk = r.id AND rv.is_validation_completed = TRUE
			        ) val ON TRUE
			        LEFT JOIN LATERAL (
			          SELECT STRING_AGG(iscat.sub_category, ', ' ORDER BY iscat.insp_sub_category_id) AS sub_category
			          FROM inspection_sub_category iscat
			          WHERE iscat.insp_sub_category_id = ANY(
			            STRING_TO_ARRAY(REPLACE(COALESCE(r.material, ''), ' ', ''), ',')::BIGINT[]
			          )
			        ) material_data ON TRUE
			        LEFT JOIN LATERAL (
						    SELECT
						        d.inspection_status,
						        d.ae_remarks
						    FROM rfi_inspection_details d
						    WHERE d.rfi_id_fk = r.id
						      AND d.uploaded_by = 'Engg'
						    ORDER BY d.id DESC
						    LIMIT 1   ) ie ON TRUE
			        WHERE (:projectId IS NULL OR r.project_id::text = :projectId)
			          AND (:contractId IS NULL OR r.contract_id::text = :contractId)
			          AND (
			              :rfiCategory IS NULL
			              OR UPPER(r.rfi_category::text) = UPPER(:rfiCategory)
			          )
			          AND (
			              CAST(:dateFrom AS DATE) IS NULL
			              OR r.date_of_submission::date >= CAST(:dateFrom AS DATE)
			          )
			          AND (
			              CAST(:dateTo AS DATE) IS NULL
			              OR r.date_of_submission::date <= CAST(:dateTo AS DATE)
			          )
			        ORDER BY r.project_id, r.contract_id, r.date_of_submission, r.id
			        """, nativeQuery = true)
			List<RfiSummaryProjection> findRfiSummaryReport(
			        @Param("projectId") String projectId,
			        @Param("contractId") String contractId,
			        @Param("rfiCategory") String rfiCategory,
			        @Param("dateFrom") LocalDate dateFrom,
			        @Param("dateTo") LocalDate dateTo);


			// Measurement query is unchanged: it already returns component, element and activityName per row (WORK RFIs).
			@Query(value = """
			        SELECT
			            m.rfi_id_fk AS "rfiId",
			            m.measurement_type AS "measurementType",

			            m.length AS "length",
			            m.breadth AS "breadth",
			            m.height AS "height",

			            m.no_of_items AS "noOfItems",
			            m.weight AS "weight",
			            m.units AS "units",
			            m.total_qty AS "totalQty",

			            COALESCE(activity_data.component, '') AS "component",
			            COALESCE(activity_data.component_id, '') AS "element",
			            COALESCE(activity_data.activity, '') AS "activityName"

			        FROM measurements m

			        -- Activity, Component and Element details
			        LEFT JOIN LATERAL (
			            SELECT
			                STRING_AGG(
			                    DISTINCT pa.p6_activity_name,
			                    ', ' ORDER BY pa.p6_activity_name
			                ) AS activity,

			                STRING_AGG(
			                    DISTINCT pa.component::text,
			                    ', ' ORDER BY pa.component::text
			                ) AS component,

			                STRING_AGG(
			                    DISTINCT pa.component_id::text,
			                    ', ' ORDER BY pa.component_id::text
			                ) AS component_id

			            FROM UNNEST(
			                STRING_TO_ARRAY(
			                    REPLACE(COALESCE(m.activity_id_fk::text, ''), ' ', ''),
			                    ','
			                )
			            ) a(value)

			            JOIN p6_activities pa
			                ON pa.p6_activity_id::text = BTRIM(a.value)

			        ) activity_data ON TRUE

			        WHERE m.rfi_id_fk IN (:rfiIds)

			        ORDER BY m.rfi_id_fk, m.id

			        """, nativeQuery = true)
			List<RfiMeasurementProjection> findSummaryMeasurements(
			        @Param("rfiIds") List<Long> rfiIds
			);



			@Query(value = """
			        SELECT DISTINCT p.project_id::text AS project_id, p.project_name AS project_name
			        FROM rfi_data r
			        INNER JOIN contract c ON c.contract_id = r.contract_id
			        INNER JOIN project p ON p.project_id = c.project_id_fk
			        ORDER BY p.project_name
			        """, nativeQuery = true)
			List<Object[]> findSummaryProjects();

			@Query(value = """
			        SELECT DISTINCT c.contract_id::text AS contract_id,
			                        c.contract_short_name AS contract_name
			        FROM contract c
			        WHERE c.project_id_fk::text = :projectId
			          AND EXISTS (
			              SELECT 1
			              FROM rfi_data r
			              WHERE r.contract_id::text = c.contract_id::text
			          )
			        ORDER BY c.contract_short_name
			        """, nativeQuery = true)
			List<Object[]> findSummaryContracts(@Param("projectId") String projectId);
			
			
			@Query(value = """
				    SELECT DISTINCT
				        CAST(p.project_id AS VARCHAR) AS project_id,
				        p.project_name AS project_name
				    FROM project p
				    WHERE EXISTS (
				        SELECT 1
				        FROM contract c
				        INNER JOIN rfi_data r
				            ON r.contract_id = c.contract_id
				        WHERE c.project_id_fk = p.project_id
				          AND (
				              :isAdmin = TRUE
				              OR EXISTS (
				                  SELECT 1
				                  FROM contract_executive ce
				                  WHERE ce.contract_id_fk = c.contract_id
				                    AND ce.executive_user_id_fk = :userId
				              )
				          )
				    )
				    ORDER BY p.project_name
				    """, nativeQuery = true)
				List<Object[]> findSummaryProject(
				        @Param("userId") String userId,
				        @Param("isAdmin") boolean isAdmin
				);
				
				
				@Query(value = """
					    SELECT DISTINCT
					        CAST(c.contract_id AS VARCHAR) AS contract_id,
					        c.contract_short_name AS contract_name
					    FROM contract c
					    WHERE c.project_id_fk::text = :projectId
					      AND EXISTS (
					          SELECT 1
					          FROM rfi_data r
					          WHERE r.contract_id::text = c.contract_id::text
					      )
					      AND (
					          :isAdmin = TRUE
					          OR EXISTS (
					              SELECT 1
					              FROM contract_executive ce
					              WHERE ce.contract_id_fk = c.contract_id
					                AND ce.executive_user_id_fk = :userId
					          )
					      )
					    ORDER BY c.contract_short_name
					    """, nativeQuery = true)
					List<Object[]> findSummaryContract(
					        @Param("projectId") String projectId,
					        @Param("userId") String userId,
					        @Param("isAdmin") boolean isAdmin
					);

			@Query(value = """
			        SELECT DISTINCT TRIM(r.rfi_category::text) AS rfi_category
			        FROM rfi_data r
			        INNER JOIN contract c ON c.contract_id = r.contract_id
			        WHERE c.project_id_fk::text = :projectId
			          AND r.contract_id::text = :contractId
			          AND r.rfi_category IS NOT NULL
			          AND TRIM(r.rfi_category::text) <> ''
			        ORDER BY 1
			        """, nativeQuery = true)
			List<String> findSummaryCategories(
			        @Param("projectId") String projectId,
			        @Param("contractId") String contractId);

			@Query(value = """
				    SELECT
				        TO_CHAR(MIN(r.date_of_submission::date), 'YYYY-MM-DD') AS min_date,
				        TO_CHAR(MAX(r.date_of_submission::date), 'YYYY-MM-DD') AS max_date
				    FROM rfi_data r
				    WHERE r.project_id::text = :projectId
				      AND r.contract_id::text = :contractId
				      AND (
				          :rfiCategory IS NULL
				          OR UPPER(r.rfi_category::text) = UPPER(:rfiCategory)
				      )
				      AND r.date_of_submission IS NOT NULL
				    """, nativeQuery = true)
				List<Object[]> findSummaryDateRange(
				    @Param("projectId") String projectId,
				    @Param("contractId") String contractId,
				    @Param("rfiCategory") String rfiCategory);

			/* RFI EXPORT SUMMARY REPORT QUERIES - END */
				
				
				
				
				
				
				
				
				
				
				
				
				
				
				
				

				
				

				
				
				//RFI Log page Table and filter query.
				// RFI LOG Table Data Query

			
			
			@Query(value = """
			        SELECT
			            r.id AS id,
			            MAX(r.rfi_id) AS rfi_id,
			            MAX(r.rfi_category::text) AS rfi_category,
			            MAX(s.structure) AS structure,
			            MAX(r.component) AS component,
			            MAX(r.element) AS element,
			            MAX(rdesc.rfi_descriptions) AS rfi_description,
			            MAX(r.created_by) AS rfi_requested_by,
			            MAX(r.client_department) AS department,
			            MAX(assigned.assigned_names) AS person,
			
			            MAX(
			                TO_CHAR(
			                    r.created_at,
			                    'DD-MM-YYYY'
			                )
			            ) AS date_raised,
			
			            MAX(
			                TO_CHAR(
			                    r.contractor_submitted_on,
			                    'DD-MM-YYYY'
			                )
			            ) AS con_responded_date,
			
			            MAX(
			                TO_CHAR(
			                    r.engineer_submitted_on,
			                    'DD-MM-YYYY'
			                )
			            ) AS engg_responded_date,
			
			            MAX(ie.inspection_status) AS engg_approval,
			            MAX(r.status) AS status,
			            MAX(r.e_sign_status) AS e_status,
			
			            MAX(
			                COALESCE(
			                	r.rejection_reason,
			                    r.reason_for_delete,
			                    rv.remarks,
			                    ie.ae_remarks
			                )
			            ) AS notes,
			
			            MAX(rv.action) AS validation_status,
			            MAX(r.project_name) AS project,
			            MAX(r.work_short_name) AS work,
			            MAX(r.contract_short_name) AS contract,
			            MAX(rep.user_name) AS name_of_representative,
			
			            MAX(r.txn_id) AS "txnId",
			
			            (
			                BOOL_OR(COALESCE(r.is_reopened, FALSE))
			                AND MAX(r.status) NOT IN (
			                    'INSPECTION_DONE',
			                    'CANCELLED',
			                    'DELETED',
			                    'REJECTED'
			                )
			            ) AS "isRfiReOpened",
			            r.rfi_required AS isRfiRequired
			
			        FROM rfi_data r
			
			        /*
			         * STRUCTURE
			         */
			        LEFT JOIN structure s
			            ON r.structure_id = s.structure_id
			
			        LEFT JOIN LATERAL (
			            SELECT
			                STRING_AGG(
			                    DISTINCT pa.component,
			                    ', ' ORDER BY pa.component
			                ) AS component_names
			            FROM p6_activities pa
			            WHERE pa.p6_activity_id::text = ANY(
			                string_to_array(
			                    REPLACE(COALESCE(r.component, ''), ' ', ''),
			                    ','
			                )
			            )
			        ) component_data ON TRUE
			
			        LEFT JOIN LATERAL (
			            SELECT
			                STRING_AGG(
			                    DISTINCT pa.component_id,
			                    ', ' ORDER BY pa.component_id
			                ) AS element_names
			            FROM p6_activities pa
			            WHERE pa.p6_activity_id::text = ANY(
			                string_to_array(
			                    REPLACE(COALESCE(r.element, ''), ' ', ''),
			                    ','
			                )
			            )
			        ) element_data ON TRUE
			
			        /*
			         * REPRESENTATIVE
			         */
			        LEFT JOIN "user" rep
			            ON rep.user_id = r.user_id_of_representative
			
			        LEFT JOIN LATERAL (
			            SELECT
			                STRING_AGG(
			                    u.user_name,
			                    ', '
			                    ORDER BY u.user_name
			                ) AS assigned_names
			            FROM "user" u
			            WHERE u.user_id = ANY(
			                string_to_array(
			                    REPLACE(
			                        COALESCE(r.assigned_person_userid, ''),
			                        ' ',
			                        ''
			                    ),
			                    ','
			                )
			            )
			        ) assigned ON TRUE
			
			        LEFT JOIN LATERAL (
			            SELECT
			                STRING_AGG(
			                    rd.rfi_description,
			                    ', '
			                    ORDER BY rd.id
			                ) AS rfi_descriptions
			            FROM rfi_description rd
			            WHERE rd.id::text = ANY(
			                string_to_array(
			                    REPLACE(
			                        COALESCE(r.rfi_description, ''),
			                        ' ',
			                        ''
			                    ),
			                    ','
			                )
			            )
			        ) rdesc ON TRUE
			
			        /*
			         * CONTRACTOR INSPECTION
			         */
			        LEFT JOIN LATERAL (
			            SELECT
			                d.inspection_date
			            FROM rfi_inspection_details d
			            WHERE d.rfi_id_fk = r.id
			              AND d.uploaded_by != 'Engg'
			            ORDER BY d.id DESC
			            LIMIT 1
			        ) ic ON TRUE
			
			        /*
			         * ENGINEER INSPECTION
			         */
			        LEFT JOIN LATERAL (
			            SELECT
			                d.inspection_date,
			                d.inspection_status,
			                d.ae_remarks
			            FROM rfi_inspection_details d
			            WHERE d.rfi_id_fk = r.id
			              AND d.uploaded_by = 'Engg'
			            ORDER BY d.id DESC
			            LIMIT 1
			        ) ie ON TRUE
			
			        /*
			         * LATEST VALIDATION
			         */
			        LEFT JOIN LATERAL (
			            SELECT
			                v.action,
			                v.remarks
			            FROM rfi_validation v
			            WHERE v.rfi_id_fk = r.id
			            ORDER BY v.id DESC
			            LIMIT 1
			        ) rv ON TRUE
			
			        WHERE
			
			            /*
			             * ROLE ACCESS
			             */
			            (
			                :accessType = 'ADMIN'
			
			                OR (
			                    :accessType = 'DATA_ADMIN'
			                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
			                )
			
			                OR (
			                    :accessType = 'PERMISSION'
			                    AND EXISTS (
			                        SELECT 1
			                        FROM user_permissions up
			                        WHERE up.user_id = :userId
			                          AND UPPER(TRIM(up.module_name)) = 'RFI'
			                          AND UPPER(TRIM(up.permission_type)) =
			                              UPPER(TRIM(r.rfi_category::text))
			
			                          AND (
			                              (
			                                  up.can_create = TRUE
			                                  AND (
			                                      r.created_by_user_id = :userId
			                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) =
			                                         LOWER(:userId)
			                                  )
			                              )
			
			                              OR (
			                                  up.can_inspect = TRUE
			                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) =
			                                      LOWER(:userId)
			                              )
			
			                              OR (
			                                  up.can_verify = TRUE
			                                  AND :userId = ANY(
			                                      string_to_array(
			                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
			                                          ','
			                                      )
			                                  )
			                              )
			
			                              OR (
			                                  :accessType <> 'DATA_ADMIN'
			                                  AND up.can_validate = TRUE
			                                  AND EXISTS (
			                                      SELECT 1
			                                      FROM rfi_validation rv_user
			                                      WHERE rv_user.rfi_id_fk = r.id
			                                        AND rv_user.sent_to_user_id = :userId
			                                  )
			                              )
			
			                              OR (
			                                  up.can_view = TRUE
			                                  AND CAST(r.contract_id AS TEXT) IN (:contracts)
			                              )
			                          )
			                    )
			                )
			            )
			
			            /*
			             * PROJECT
			             */
			            AND (
			                NULLIF(CAST(:projectId AS TEXT), '') IS NULL
			                OR r.project_id = NULLIF(CAST(:projectId AS TEXT), '')
			            )
			
			            /*
			             * CONTRACT
			             */
			            AND (
			                NULLIF(CAST(:contractId AS TEXT), '') IS NULL
			                OR r.contract_id = NULLIF(CAST(:contractId AS TEXT), '')
			            )
			
			            /*
			             * STRUCTURE
			             */
			            AND (
			                :structureId IS NULL
			                OR r.structure_id = :structureId
			            )
			
			            /*
			             * STRUCTURE TYPE
			             */
			            AND (
			                NULLIF(CAST(:structureType AS TEXT), '') IS NULL
			                OR r.structure_type = NULLIF(CAST(:structureType AS TEXT), '')
			            )
			
			            /*
			             * COMPONENT FILTER
			             */
			            AND (
			                NULLIF(BTRIM(CAST(:componentId AS TEXT)), '') IS NULL
			                OR EXISTS (
			                    SELECT 1
			                    FROM unnest(
			                        string_to_array(
			                            REPLACE(COALESCE(r.component, ''), ' ', ''),
			                            ','
			                        )
			                    ) AS saved_component(activity_id)
			                    WHERE TRIM(saved_component.activity_id) = ANY(
			                        SELECT TRIM(selected_component.value)
			                        FROM unnest(
			                            string_to_array(CAST(:componentId AS TEXT), ',')
			                        ) AS selected_component(value)
			                    )
			                )
			            )
			
			            /*
			             * ELEMENT FILTER
			             */
			            AND (
			                NULLIF(BTRIM(CAST(:elementId AS TEXT)), '') IS NULL
			                OR EXISTS (
			                    SELECT 1
			                    FROM unnest(
			                        string_to_array(
			                            REPLACE(COALESCE(r.element, ''), ' ', ''),
			                            ','
			                        )
			                    ) AS saved_element(activity_id)
			                    WHERE TRIM(saved_element.activity_id) = ANY(
			                        SELECT TRIM(selected_element.value)
			                        FROM unnest(
			                            string_to_array(CAST(:elementId AS TEXT), ',')
			                        ) AS selected_element(value)
			                    )
			                )
			            )
			
			            /*
			             * ITEM
			             */
			            AND (
			                :itemId IS NULL
			                OR r.item = :itemId
			            )
			
			            /*
			             * MATERIAL
			             */
			            AND (
			                NULLIF(CAST(:materialId AS TEXT), '') IS NULL
			                OR NULLIF(CAST(:materialId AS TEXT), '') = ANY(
			                    string_to_array(
			                        REPLACE(COALESCE(r.material, ''), ' ', ''),
			                        ','
			                    )
			                )
			            )
			
			            /*
			             * RFI CATEGORY
			             */
			            AND (
			                NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
			                OR r.rfi_category::text =
			                   NULLIF(CAST(:rfiCategory AS TEXT), '')
			            )
			
			            /*
			             * QUALITY / SAFETY
			             */
			            AND (
			                :qualityOrSafetyId IS NULL
			                OR EXISTS (
			                    SELECT 1
			                    FROM unnest(
			                        string_to_array(
			                            REPLACE(COALESCE(r.rfi_description, ''), ' ', ''),
			                            ','
			                        )
			                    ) AS selected_description(description_id)
			                    WHERE selected_description.description_id =
			                          CAST(:qualityOrSafetyId AS TEXT)
			                )
			            )
			
			            /*
			             * FILTER STATUS
			             */
			            AND (
			                CAST(:filterStatus AS TEXT) IS NULL
			                OR CAST(:filterStatus AS TEXT) = ''
			
			                OR (
			                    'REOPENED' = ANY(
			                        string_to_array(
			                            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
			                            ','
			                        )
			                    )
			                    AND COALESCE(r.is_reopened, FALSE) = TRUE
			                    AND r.status NOT IN (
			                        'INSPECTION_DONE',
			                        'CANCELLED',
			                        'DELETED',
			                        'REJECTED'
			                    )
			                )
			
			                OR (
			                    'APPROVED' = ANY(
			                        string_to_array(
			                            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
			                            ','
			                        )
			                    )
			                    AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
			                    AND r.status = 'INSPECTION_DONE'
			                )
			
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
			
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
			
			                OR (
			                    NOT (
			                        'APPROVED' = ANY(
			                            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
			                        )
			                        OR 'REJECTED' = ANY(
			                            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
			                        )
			                        OR 'CLOSED' = ANY(
			                            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
			                        )
			                        OR 'REOPENED' = ANY(
			                            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
			                        )
			                    )
			                    AND r.status = ANY(
			                        string_to_array(
			                            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
			                            ','
			                        )
			                    )
			                )
			            )
			
			            /*
			             * RFI ID
			             */
			            AND (
			                CAST(:rfiId AS BIGINT) IS NULL
			                OR r.id = CAST(:rfiId AS BIGINT)
			            )
			
			        GROUP BY r.id
			
			        ORDER BY
			            MAX(r.date_of_submission) DESC NULLS LAST,
			            MAX(r.created_at) DESC,
			            r.id DESC
			        """, nativeQuery = true)
			List<RfiLogDTO> findFilteredRfiLogs(
			        @Param("accessType") String accessType,
			        @Param("userId") String userId,
			        @Param("contracts") List<String> contracts,
			        @Param("projectId") String projectId,
			        @Param("contractId") String contractId,
			        @Param("structureId") Integer structureId,
			        @Param("structureType") String structureType,
			        @Param("componentId") String componentId,
			        @Param("elementId") String elementId,
			        @Param("itemId") Integer itemId,
			        @Param("materialId") String materialId,
			        @Param("rfiCategory") String rfiCategory,
			        @Param("qualityOrSafetyId") Integer qualityOrSafetyId,
			        @Param("filterStatus") String filterStatus,
			        @Param("rfiId") Long rfiId
			);


				// ============================================================
				//RFI LOG PAGE FILTERS
				// RFI CATEGORY FILTER

				// ============================================================

				@Query(value = """
				    SELECT DISTINCT
				        r.rfi_category::text AS rfiCategory
				    FROM rfi_data r
				    LEFT JOIN LATERAL (
				        SELECT
				            d.inspection_status,
				            d.ae_remarks
				        FROM rfi_inspection_details d
				        WHERE d.rfi_id_fk = r.id
				          AND d.uploaded_by = 'Engg'
				        ORDER BY d.id DESC
				        LIMIT 1
				    ) ie ON TRUE
				    LEFT JOIN LATERAL (
				        SELECT v.action, v.remarks
				        FROM rfi_validation v
				        WHERE v.rfi_id_fk = r.id
				        ORDER BY v.id DESC
				        LIMIT 1
				    ) rv ON TRUE
				    WHERE
				        r.rfi_category IS NOT NULL
				        /*
				         * PROJECT
				         */
				        AND (
				            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
				            OR r.project_id =
				                NULLIF(CAST(:projectId AS TEXT), '')
				        )
				        /*
				         * CONTRACT
				         */
				        AND (
				            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
				            OR r.contract_id =
				                NULLIF(CAST(:contractId AS TEXT), '')
				        )
				        /*
				         * STRUCTURE TYPE
				         */
				        AND (
				            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
				            OR r.structure_type =
				                NULLIF(CAST(:structureType AS TEXT), '')
				        )
				        /*
				         * STRUCTURE
				         */
				        AND (
				            :structureId IS NULL
				            OR r.structure_id = :structureId
				        )
				        /*
				         * ITEM
				         */
				        AND (
				            :itemId IS NULL
				            OR r.item = :itemId
				        )
				        /*
				         * MATERIAL
				         */
				        AND (
				            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
				            OR NULLIF(
				                CAST(:materialId AS TEXT),
				                ''
				            ) = ANY(
				                string_to_array(
				                    replace(
				                        COALESCE(r.material, ''),
				                        ' ',
				                        ''
				                    ),
				                    ','
				                )
				            )
				        )
				        /*
				         * QUALITY / SAFETY
				         *
				         * r.rfi_description = '1,5,10'
				         *
				         * qualityOrSafetyId = 5
				         */
				        AND (
				            :qualityOrSafetyId IS NULL
				            OR EXISTS (
				                SELECT 1
				                FROM unnest(
				                    string_to_array(
				                        replace(
				                            COALESCE(
				                                r.rfi_description,
				                                ''
				                            ),
				                            ' ',
				                            ''
				                        ),
				                        ','
				                    )
				                ) AS selected_description(description_id)
				                WHERE selected_description.description_id =
				                      CAST(
				                          :qualityOrSafetyId AS TEXT
				                      )
				            )
				        )
				        /*
				         * ROLE ACCESS
				         */
				        AND (
				                :accessType = 'ADMIN'
				                OR (
				                    :accessType = 'DATA_ADMIN'
				                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
				                )
				                OR (
				                    :accessType = 'PERMISSION'
				                    AND EXISTS (
				                        SELECT 1
				                        FROM user_permissions up
				                        WHERE up.user_id = :userId
				                          AND UPPER(TRIM(up.module_name)) = 'RFI'
				                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
				                          AND (
				                              (
				                                  up.can_create = TRUE
				                                  AND (
				                                      r.created_by_user_id = :userId
				                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
				                                  )
				                              )
				                              OR (
				                                  up.can_inspect = TRUE
				                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
				                              )
				                              OR (
				                                  up.can_verify = TRUE
				                                  AND :userId = ANY(
				                                      string_to_array(
				                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
				                                          ','
				                                      )
				                                  )
				                              )
				                              OR (
												    :accessType <> 'DATA_ADMIN'
												    AND up.can_validate = TRUE
												    AND EXISTS (
												        SELECT 1
												        FROM rfi_validation rv_user
												        WHERE rv_user.rfi_id_fk = r.id
												          AND rv_user.sent_to_user_id = :userId
												    )
												)
				                              OR (
				                                up.can_view = TRUE
				                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
				                            )
				                          )
				                    )
				                )
				            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
									AND (
									    CAST(:rfiId AS BIGINT) IS NULL
									    OR r.id = CAST(:rfiId AS BIGINT)
									)
								    ORDER BY r.rfi_category::text
								    """, nativeQuery = true)
								List<RfiCategoryFilterDto> getRfiLogCategories(
								        @Param("accessType")
								        String accessType,
								        @Param("userId")
								        String userId,
								        @Param("contracts")
								        List<String> contracts,
								        @Param("projectId")
								        String projectId,
								        @Param("contractId")
								        String contractId,
								        @Param("structureType")
								        String structureType,
								        @Param("structureId")
								        Integer structureId,
								        @Param("itemId")
								        Integer itemId,
								        @Param("materialId")
								        String materialId,
								        @Param("qualityOrSafetyId")
								        Integer qualityOrSafetyId,
								        @Param("filterStatus")
								        String filterStatus,
								        @Param("rfiId") Long rfiId
								);

				// ============================================================
				// PROJECT FILTER

				// ============================================================

				@Query(value = """
				    SELECT DISTINCT
				        p.project_id AS projectId,
				        p.project_name AS projectName
				    FROM rfi_data r
				    LEFT JOIN LATERAL (
				        SELECT
				            d.inspection_status,
				            d.ae_remarks
				        FROM rfi_inspection_details d
				        WHERE d.rfi_id_fk = r.id
				          AND d.uploaded_by = 'Engg'
				        ORDER BY d.id DESC
				        LIMIT 1
				    ) ie ON TRUE
				    LEFT JOIN LATERAL (
				        SELECT v.action, v.remarks
				        FROM rfi_validation v
				        WHERE v.rfi_id_fk = r.id
				        ORDER BY v.id DESC
				        LIMIT 1
				    ) rv ON TRUE
				    INNER JOIN project p
				        ON r.project_id = p.project_id
				    WHERE
				        p.project_name IS NOT NULL
				        AND p.project_name <> ''
				        /*
				         * CONTRACT
				         */
				        AND (
				            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
				            OR r.contract_id =
				                NULLIF(CAST(:contractId AS TEXT), '')
				        )
				        /*
				         * RFI CATEGORY
				         */
				        AND (
				            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
				            OR r.rfi_category::text =
				                NULLIF(CAST(:rfiCategory AS TEXT), '')
				        )
				        /*
				         * STRUCTURE TYPE
				         */
				        AND (
				            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
				            OR r.structure_type =
				                NULLIF(CAST(:structureType AS TEXT), '')
				        )
				        /*
				         * STRUCTURE
				         */
				        AND (
				            :structureId IS NULL
				            OR r.structure_id = :structureId
				        )
				        /*
				         * ITEM
				         */
				        AND (
				            :itemId IS NULL
				            OR r.item = :itemId
				        )
				        /*
				         * MATERIAL
				         */
				        AND (
				            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
				            OR NULLIF(
				                CAST(:materialId AS TEXT),
				                ''
				            ) = ANY(
				                string_to_array(
				                    replace(
				                        COALESCE(r.material, ''),
				                        ' ',
				                        ''
				                    ),
				                    ','
				                )
				            )
				        )
				        /*
				         * QUALITY / SAFETY
				         */
				        AND (
				            :qualityOrSafetyId IS NULL
				            OR EXISTS (
				                SELECT 1
				                FROM unnest(
				                    string_to_array(
				                        replace(
				                            COALESCE(
				                                r.rfi_description,
				                                ''
				                            ),
				                            ' ',
				                            ''
				                        ),
				                        ','
				                    )
				                ) AS selected_description(description_id)
				                WHERE selected_description.description_id =
				                      CAST(:qualityOrSafetyId AS TEXT)
				            )
				        )
				        /*
				         * ROLE ACCESS
				         */
				        AND (
				                :accessType = 'ADMIN'
				                OR (
				                    :accessType = 'DATA_ADMIN'
				                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
				                )
				                OR (
				                    :accessType = 'PERMISSION'
				                    AND EXISTS (
				                        SELECT 1
				                        FROM user_permissions up
				                        WHERE up.user_id = :userId
				                          AND UPPER(TRIM(up.module_name)) = 'RFI'
				                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
				                          AND (
				                              (
				                                  up.can_create = TRUE
				                                  AND (
				                                      r.created_by_user_id = :userId
				                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
				                                  )
				                              )
				                              OR (
				                                  up.can_inspect = TRUE
				                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
				                              )
				                              OR (
				                                  up.can_verify = TRUE
				                                  AND :userId = ANY(
				                                      string_to_array(
				                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
				                                          ','
				                                      )
				                                  )
				                              )
				                              OR (
												    :accessType <> 'DATA_ADMIN'
												    AND up.can_validate = TRUE
												    AND EXISTS (
												        SELECT 1
												        FROM rfi_validation rv_user
												        WHERE rv_user.rfi_id_fk = r.id
												          AND rv_user.sent_to_user_id = :userId
												    )
												)
				                              OR (
				                                up.can_view = TRUE
				                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
				                            )
				                          )
				                    )
				                )
				            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
								AND (
								    CAST(:rfiId AS BIGINT) IS NULL
								    OR r.id = CAST(:rfiId AS BIGINT)
								)
								    ORDER BY p.project_name
								    """, nativeQuery = true)
								List<ProjectFilterDto> getRfiLogProjects(
								        @Param("accessType")
								        String accessType,
								        @Param("userId")
								        String userId,
								        @Param("contracts")
								        List<String> contracts,
								        @Param("contractId")
								        String contractId,
								        @Param("rfiCategory")
								        String rfiCategory,
								        @Param("structureType")
								        String structureType,
								        @Param("structureId")
								        Integer structureId,
								        @Param("itemId")
								        Integer itemId,
								        @Param("materialId")
								        String materialId,
								        @Param("qualityOrSafetyId")
								        Integer qualityOrSafetyId,
								        @Param("filterStatus")
								        String filterStatus,
								        @Param("rfiId") Long rfiId
								);

						// ============================================================
						// CONTRACT FILTER
						
						// ============================================================
						
						@Query(value = """
						    SELECT DISTINCT
						        c.contract_id AS contractId,
						        c.contract_short_name AS contractName
						    FROM rfi_data r
						    LEFT JOIN LATERAL (
						        SELECT
						            d.inspection_status,
						            d.ae_remarks
						        FROM rfi_inspection_details d
						        WHERE d.rfi_id_fk = r.id
						          AND d.uploaded_by = 'Engg'
						        ORDER BY d.id DESC
						        LIMIT 1
						    ) ie ON TRUE
						    LEFT JOIN LATERAL (
						        SELECT v.action, v.remarks
						        FROM rfi_validation v
						        WHERE v.rfi_id_fk = r.id
						        ORDER BY v.id DESC
						        LIMIT 1
						    ) rv ON TRUE
						    INNER JOIN contract c
						        ON r.contract_id = c.contract_id
						    WHERE
						        c.contract_short_name IS NOT NULL
						        AND c.contract_short_name <> ''
						        /*
						         * PROJECT
						         */
						        AND (
						            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
						            OR r.project_id =
						                NULLIF(CAST(:projectId AS TEXT), '')
						        )
						        /*
						         * RFI CATEGORY
						         */
						        AND (
						            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
						            OR r.rfi_category::text =
						                NULLIF(CAST(:rfiCategory AS TEXT), '')
						        )
						        /*
						         * STRUCTURE TYPE
						         */
						        AND (
						            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
						            OR r.structure_type =
						                NULLIF(CAST(:structureType AS TEXT), '')
						        )
						        /*
						         * STRUCTURE
						         */
						        AND (
						            :structureId IS NULL
						            OR r.structure_id = :structureId
						        )
						        /*
						         * ITEM
						         */
						        AND (
						            :itemId IS NULL
						            OR r.item = :itemId
						        )
						        /*
						         * MATERIAL
						         */
						        AND (
						            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
						            OR NULLIF(
						                CAST(:materialId AS TEXT),
						                ''
						            ) = ANY(
						                string_to_array(
						                    replace(
						                        COALESCE(r.material, ''),
						                        ' ',
						                        ''
						                    ),
						                    ','
						                )
						            )
						        )
						        /*
						         * QUALITY / SAFETY
						         */
						        AND (
						            :qualityOrSafetyId IS NULL
						            OR EXISTS (
						                SELECT 1
						                FROM unnest(
						                    string_to_array(
						                        replace(
						                            COALESCE(
						                                r.rfi_description,
						                                ''
						                            ),
						                            ' ',
						                            ''
						                        ),
						                        ','
						                    )
						                ) AS selected_description(description_id)
						                WHERE selected_description.description_id =
						                      CAST(:qualityOrSafetyId AS TEXT)
						            )
						        )
						        /*
						         * ROLE ACCESS
						         */
						        AND (
						                :accessType = 'ADMIN'
						                OR (
						                    :accessType = 'DATA_ADMIN'
						                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
						                )
						                OR (
						                    :accessType = 'PERMISSION'
						                    AND EXISTS (
						                        SELECT 1
						                        FROM user_permissions up
						                        WHERE up.user_id = :userId
						                          AND UPPER(TRIM(up.module_name)) = 'RFI'
						                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
						                          AND (
						                              (
						                                  up.can_create = TRUE
						                                  AND (
						                                      r.created_by_user_id = :userId
						                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
						                                  )
						                              )
						                              OR (
						                                  up.can_inspect = TRUE
						                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
						                              )
						                              OR (
						                                  up.can_verify = TRUE
						                                  AND :userId = ANY(
						                                      string_to_array(
						                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
						                                          ','
						                                      )
						                                  )
						                              )
						                              OR (
												    :accessType <> 'DATA_ADMIN'
												    AND up.can_validate = TRUE
												    AND EXISTS (
												        SELECT 1
												        FROM rfi_validation rv_user
												        WHERE rv_user.rfi_id_fk = r.id
												          AND rv_user.sent_to_user_id = :userId
												    )
													)
						                              OR (
						                                up.can_view = TRUE
						                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
						                            )
						                          )
						                    )
						                )
						            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									   OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
											AND (
												    CAST(:rfiId AS BIGINT) IS NULL
												    OR r.id = CAST(:rfiId AS BIGINT)
												)
											    ORDER BY c.contract_short_name
											    """, nativeQuery = true)
											List<ContractFilterDto> getRfiLogContracts(
											        @Param("accessType")
											        String accessType,
											        @Param("userId")
											        String userId,
											        @Param("contracts")
											        List<String> contracts,
											        @Param("projectId")
											        String projectId,
											        @Param("rfiCategory")
											        String rfiCategory,
											        @Param("structureType")
											        String structureType,
											        @Param("structureId")
											        Integer structureId,
											        @Param("itemId")
											        Integer itemId,
											        @Param("materialId")
											        String materialId,
											        @Param("qualityOrSafetyId")
											        Integer qualityOrSafetyId,
											        @Param("filterStatus")
											        String filterStatus,
											        @Param("rfiId") Long rfiId
											);

								// ============================================================
								// STRUCTURE TYPE FILTER
								
								// ============================================================
								
								@Query(value = """
								    SELECT DISTINCT
								        st.structure_type AS structureType
								    FROM rfi_data r
								    LEFT JOIN LATERAL (
								        SELECT
								            d.inspection_status,
								            d.ae_remarks
								        FROM rfi_inspection_details d
								        WHERE d.rfi_id_fk = r.id
								          AND d.uploaded_by = 'Engg'
								        ORDER BY d.id DESC
								        LIMIT 1
								    ) ie ON TRUE
								    LEFT JOIN LATERAL (
								        SELECT v.action, v.remarks
								        FROM rfi_validation v
								        WHERE v.rfi_id_fk = r.id
								        ORDER BY v.id DESC
								        LIMIT 1
								    ) rv ON TRUE
								    INNER JOIN structure_type st
								        ON r.structure_type = st.structure_type
								    WHERE
								        r.structure_type IS NOT NULL
								        AND r.structure_type <> ''
								        /*
								         * PROJECT
								         */
								        AND (
								            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
								            OR r.project_id =
								                NULLIF(CAST(:projectId AS TEXT), '')
								        )
								        /*
								         * CONTRACT
								         */
								        AND (
								            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
								            OR r.contract_id =
								                NULLIF(CAST(:contractId AS TEXT), '')
								        )
								        /*
								         * STRUCTURE
								         */
								        AND (
								            :structureId IS NULL
								            OR r.structure_id = :structureId
								        )
								        /*
								         * RFI CATEGORY
								         */
								        AND (
								            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
								            OR r.rfi_category::text =
								                NULLIF(CAST(:rfiCategory AS TEXT), '')
								        )
								        /*
								         * ITEM
								         */
								        AND (
								            :itemId IS NULL
								            OR r.item = :itemId
								        )
								        /*
								         * MATERIAL
								         */
								        AND (
								            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
								            OR NULLIF(
								                CAST(:materialId AS TEXT),
								                ''
								            ) = ANY(
								                string_to_array(
								                    replace(
								                        COALESCE(r.material, ''),
								                        ' ',
								                        ''
								                    ),
								                    ','
								                )
								            )
								        )
								        /*
								         * QUALITY / SAFETY
								         */
								        AND (
								            :qualityOrSafetyId IS NULL
								            OR EXISTS (
								                SELECT 1
								                FROM unnest(
								                    string_to_array(
								                        replace(
								                            COALESCE(
								                                r.rfi_description,
								                                ''
								                            ),
								                            ' ',
								                            ''
								                        ),
								                        ','
								                    )
								                ) AS selected_description(description_id)
								                WHERE selected_description.description_id =
								                      CAST(:qualityOrSafetyId AS TEXT)
								            )
								        )
								        /*
								         * ROLE ACCESS
								         */
								        AND (
								                :accessType = 'ADMIN'
								                OR (
								                    :accessType = 'DATA_ADMIN'
								                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                )
								                OR (
								                    :accessType = 'PERMISSION'
								                    AND EXISTS (
								                        SELECT 1
								                        FROM user_permissions up
								                        WHERE up.user_id = :userId
								                          AND UPPER(TRIM(up.module_name)) = 'RFI'
								                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
								                          AND (
								                              (
								                                  up.can_create = TRUE
								                                  AND (
								                                      r.created_by_user_id = :userId
								                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                                  )
								                              )
								                              OR (
								                                  up.can_inspect = TRUE
								                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                              )
								                              OR (
								                                  up.can_verify = TRUE
								                                  AND :userId = ANY(
								                                      string_to_array(
								                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
								                                          ','
								                                      )
								                                  )
								                              )
								                              OR (
																    :accessType <> 'DATA_ADMIN'
																    AND up.can_validate = TRUE
																    AND EXISTS (
																        SELECT 1
																        FROM rfi_validation rv_user
																        WHERE rv_user.rfi_id_fk = r.id
																          AND rv_user.sent_to_user_id = :userId
																    )
																)
								                              OR (
								                                up.can_view = TRUE
								                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                            )
								                          )
								                    )
								                )
								            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
									AND (
										    CAST(:rfiId AS BIGINT) IS NULL
										    OR r.id = CAST(:rfiId AS BIGINT)
										)
									    ORDER BY st.structure_type
									    """, nativeQuery = true)
									List<StructureTypeFilterDto> getRfiLogStructureTypes(
									        @Param("accessType")
									        String accessType,
									        @Param("userId")
									        String userId,
									        @Param("contracts")
									        List<String> contracts,
									        @Param("projectId")
									        String projectId,
									        @Param("contractId")
									        String contractId,
									        @Param("structureId")
									        Integer structureId,
									        @Param("rfiCategory")
									        String rfiCategory,
									        @Param("itemId")
									        Integer itemId,
									        @Param("materialId")
									        String materialId,
									        @Param("qualityOrSafetyId")
									        Integer qualityOrSafetyId,
									        @Param("filterStatus")
									        String filterStatus,
									        @Param("rfiId") Long rfiId
									);

								// ============================================================
								// STRUCTURE FILTER
								
								// ============================================================
								
								@Query(value = """
								    SELECT DISTINCT
								        s.structure_id AS structureId,
								        s.structure AS structure
								    FROM rfi_data r
								    LEFT JOIN LATERAL (
								        SELECT
								            d.inspection_status,
								            d.ae_remarks
								        FROM rfi_inspection_details d
								        WHERE d.rfi_id_fk = r.id
								          AND d.uploaded_by = 'Engg'
								        ORDER BY d.id DESC
								        LIMIT 1
								    ) ie ON TRUE
								    LEFT JOIN LATERAL (
								        SELECT v.action, v.remarks
								        FROM rfi_validation v
								        WHERE v.rfi_id_fk = r.id
								        ORDER BY v.id DESC
								        LIMIT 1
								    ) rv ON TRUE
								    INNER JOIN structure s
								        ON r.structure_id = s.structure_id
								    WHERE
								        s.structure IS NOT NULL
								        AND s.structure <> ''
								        /*
								         * PROJECT
								         */
								        AND (
								            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
								            OR r.project_id =
								                NULLIF(CAST(:projectId AS TEXT), '')
								        )
								        /*
								         * CONTRACT
								         */
								        AND (
								            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
								            OR r.contract_id =
								                NULLIF(CAST(:contractId AS TEXT), '')
								        )
								        /*
								         * STRUCTURE TYPE
								         */
								        AND (
								            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
								            OR r.structure_type =
								                NULLIF(CAST(:structureType AS TEXT), '')
								        )
								        /*
								         * RFI CATEGORY
								         */
								        AND (
								            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
								            OR r.rfi_category::text =
								                NULLIF(CAST(:rfiCategory AS TEXT), '')
								        )
								        /*
								         * ITEM
								         */
								        AND (
								            :itemId IS NULL
								            OR r.item = :itemId
								        )
								        /*
								         * MATERIAL
								         */
								        AND (
								            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
								            OR NULLIF(
								                CAST(:materialId AS TEXT),
								                ''
								            ) = ANY(
								                string_to_array(
								                    replace(
								                        COALESCE(r.material, ''),
								                        ' ',
								                        ''
								                    ),
								                    ','
								                )
								            )
								        )
								        /*
								         * QUALITY / SAFETY
								         */
								        AND (
								            :qualityOrSafetyId IS NULL
								            OR EXISTS (
								                SELECT 1
								                FROM unnest(
								                    string_to_array(
								                        replace(
								                            COALESCE(
								                                r.rfi_description,
								                                ''
								                            ),
								                            ' ',
								                            ''
								                        ),
								                        ','
								                    )
								                ) AS selected_description(description_id)
								                WHERE selected_description.description_id =
								                      CAST(:qualityOrSafetyId AS TEXT)
								            )
								        )
								        /*
								         * ROLE ACCESS
								         */
								        AND (
								                :accessType = 'ADMIN'
								                OR (
								                    :accessType = 'DATA_ADMIN'
								                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                )
								                OR (
								                    :accessType = 'PERMISSION'
								                    AND EXISTS (
								                        SELECT 1
								                        FROM user_permissions up
								                        WHERE up.user_id = :userId
								                          AND UPPER(TRIM(up.module_name)) = 'RFI'
								                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
								                          AND (
								                              (
								                                  up.can_create = TRUE
								                                  AND (
								                                      r.created_by_user_id = :userId
								                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                                  )
								                              )
								                              OR (
								                                  up.can_inspect = TRUE
								                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                              )
								                              OR (
								                                  up.can_verify = TRUE
								                                  AND :userId = ANY(
								                                      string_to_array(
								                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
								                                          ','
								                                      )
								                                  )
								                              )
								                              OR (
																    :accessType <> 'DATA_ADMIN'
																    AND up.can_validate = TRUE
																    AND EXISTS (
																        SELECT 1
																        FROM rfi_validation rv_user
																        WHERE rv_user.rfi_id_fk = r.id
																          AND rv_user.sent_to_user_id = :userId
																  )
																  )
								                              OR (
								                                up.can_view = TRUE
								                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                            )
								                          )
								                    )
								                )
								            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
									AND (
										    CAST(:rfiId AS BIGINT) IS NULL
										    OR r.id = CAST(:rfiId AS BIGINT)
										)
									    ORDER BY s.structure
									    """, nativeQuery = true)
									List<StructureFilterDto> getRfiLogStructures(
									        @Param("accessType")
									        String accessType,
									        @Param("userId")
									        String userId,
									        @Param("contracts")
									        List<String> contracts,
									        @Param("projectId")
									        String projectId,
									        @Param("contractId")
									        String contractId,
									        @Param("structureType")
									        String structureType,
									        @Param("rfiCategory")
									        String rfiCategory,
									        @Param("itemId")
									        Integer itemId,
									        @Param("materialId")
									        String materialId,
									        @Param("qualityOrSafetyId")
									        Integer qualityOrSafetyId,
									        @Param("filterStatus")
									        String filterStatus,
									        @Param("rfiId") Long rfiId
									);

								// ============================================================
								// MATERIAL FILTER
								
								// ============================================================
								
								@Query(value = """
								    SELECT DISTINCT
								        isc.insp_sub_category_id AS materialId,
								        isc.sub_category AS materialName
								    FROM rfi_data r
								    LEFT JOIN LATERAL (
								        SELECT
								            d.inspection_status,
								            d.ae_remarks
								        FROM rfi_inspection_details d
								        WHERE d.rfi_id_fk = r.id
								          AND d.uploaded_by = 'Engg'
								        ORDER BY d.id DESC
								        LIMIT 1
								    ) ie ON TRUE
								    LEFT JOIN LATERAL (
								        SELECT v.action, v.remarks
								        FROM rfi_validation v
								        WHERE v.rfi_id_fk = r.id
								        ORDER BY v.id DESC
								        LIMIT 1
								    ) rv ON TRUE
								    INNER JOIN inspection_sub_category isc
								        ON isc.insp_sub_category_id::text = ANY(
								            string_to_array(
								                replace(
								                    COALESCE(r.material, ''),
								                    ' ',
								                    ''
								                ),
								                ','
								            )
								        )
								    WHERE
								        r.material IS NOT NULL
								        AND r.material <> ''
								        /*
								         * PROJECT
								         */
								        AND (
								            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
								            OR r.project_id =
								                NULLIF(CAST(:projectId AS TEXT), '')
								        )
								        /*
								         * CONTRACT
								         */
								        AND (
								            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
								            OR r.contract_id =
								                NULLIF(CAST(:contractId AS TEXT), '')
								        )
								        /*
								         * STRUCTURE TYPE
								         */
								        AND (
								            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
								            OR r.structure_type =
								                NULLIF(CAST(:structureType AS TEXT), '')
								        )
								        /*
								         * STRUCTURE
								         */
								        AND (
								            :structureId IS NULL
								            OR r.structure_id = :structureId
								        )
								        /*
								         * ITEM
								         */
								        AND (
								            :itemId IS NULL
								            OR r.item = :itemId
								        )
								        /*
								         * RFI CATEGORY
								         */
								        AND (
								            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
								            OR r.rfi_category::text =
								                NULLIF(CAST(:rfiCategory AS TEXT), '')
								        )
								        /*
								         * QUALITY / SAFETY
								         */
								        AND (
								            :qualityOrSafetyId IS NULL
								            OR EXISTS (
								                SELECT 1
								                FROM unnest(
								                    string_to_array(
								                        replace(
								                            COALESCE(
								                                r.rfi_description,
								                                ''
								                            ),
								                            ' ',
								                            ''
								                        ),
								                        ','
								                    )
								                ) AS selected_description(description_id)
								                WHERE selected_description.description_id =
								                      CAST(:qualityOrSafetyId AS TEXT)
								            )
								        )
								        /*
								         * ROLE ACCESS
								         */
								        AND (
								                :accessType = 'ADMIN'
								                OR (
								                    :accessType = 'DATA_ADMIN'
								                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                )
								                OR (
								                    :accessType = 'PERMISSION'
								                    AND EXISTS (
								                        SELECT 1
								                        FROM user_permissions up
								                        WHERE up.user_id = :userId
								                          AND UPPER(TRIM(up.module_name)) = 'RFI'
								                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
								                          AND (
								                              (
								                                  up.can_create = TRUE
								                                  AND (
								                                      r.created_by_user_id = :userId
								                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                                  )
								                              )
								                              OR (
								                                  up.can_inspect = TRUE
								                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                              )
								                              OR (
								                                  up.can_verify = TRUE
								                                  AND :userId = ANY(
								                                      string_to_array(
								                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
								                                          ','
								                                      )
								                                  )
								                              )
								                              OR (
																    :accessType <> 'DATA_ADMIN'
																    AND up.can_validate = TRUE
																    AND EXISTS (
																        SELECT 1
																        FROM rfi_validation rv_user
																        WHERE rv_user.rfi_id_fk = r.id
																          AND rv_user.sent_to_user_id = :userId
																  )
																  )
								                              OR (
								                                up.can_view = TRUE
								                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                            )
								                          )
								                    )
								                )
								            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									  OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
										AND (
											    CAST(:rfiId AS BIGINT) IS NULL
											    OR r.id = CAST(:rfiId AS BIGINT)
											)
										    ORDER BY isc.sub_category
										    """, nativeQuery = true)
										List<MaterialFilterDto> getRfiLogMaterials(
										        @Param("accessType")
										        String accessType,
										        @Param("userId")
										        String userId,
										        @Param("contracts")
										        List<String> contracts,
										        @Param("projectId")
										        String projectId,
										        @Param("contractId")
										        String contractId,
										        @Param("structureType")
										        String structureType,
										        @Param("structureId")
										        Integer structureId,
										        @Param("itemId")
										        Integer itemId,
										        @Param("rfiCategory")
										        String rfiCategory,
										        @Param("qualityOrSafetyId")
										        Integer qualityOrSafetyId,
										        @Param("filterStatus")
										        String filterStatus,
										        @Param("rfiId") Long rfiId
										);

							// ============================================================
							// ITEM FILTER
							
							// ============================================================
							
							@Query(value = """
							    SELECT DISTINCT
							        it.item_id AS itemId,
							        it.item_name AS itemName
							    FROM rfi_data r
							    LEFT JOIN LATERAL (
							        SELECT
							            d.inspection_status,
							            d.ae_remarks
							        FROM rfi_inspection_details d
							        WHERE d.rfi_id_fk = r.id
							          AND d.uploaded_by = 'Engg'
							        ORDER BY d.id DESC
							        LIMIT 1
							    ) ie ON TRUE
							    LEFT JOIN LATERAL (
							        SELECT v.action, v.remarks
							        FROM rfi_validation v
							        WHERE v.rfi_id_fk = r.id
							        ORDER BY v.id DESC
							        LIMIT 1
							    ) rv ON TRUE
							    INNER JOIN inspection_items it
							        ON r.item = it.item_id
							    WHERE
							        r.item IS NOT NULL
							        /*
							         * PROJECT
							         */
							        AND (
							            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
							            OR r.project_id =
							                NULLIF(CAST(:projectId AS TEXT), '')
							        )
							        /*
							         * CONTRACT
							         */
							        AND (
							            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
							            OR r.contract_id =
							                NULLIF(CAST(:contractId AS TEXT), '')
							        )
							        /*
							         * STRUCTURE TYPE
							         */
							        AND (
							            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
							            OR r.structure_type =
							                NULLIF(CAST(:structureType AS TEXT), '')
							        )
							        /*
							         * STRUCTURE
							         */
							        AND (
							            :structureId IS NULL
							            OR r.structure_id = :structureId
							        )
							        /*
							         * MATERIAL
							         */
							        AND (
							            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
							            OR NULLIF(
							                CAST(:materialId AS TEXT),
							                ''
							            ) = ANY(
							                string_to_array(
							                    replace(
							                        COALESCE(r.material, ''),
							                        ' ',
							                        ''
							                    ),
							                    ','
							                )
							            )
							        )
							        /*
							         * RFI CATEGORY
							         */
							        AND (
							            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
							            OR r.rfi_category::text =
							                NULLIF(CAST(:rfiCategory AS TEXT), '')
							        )
							        /*
							         * QUALITY / SAFETY
							         */
							        AND (
							            :qualityOrSafetyId IS NULL
							            OR EXISTS (
							                SELECT 1
							                FROM unnest(
							                    string_to_array(
							                        replace(
							                            COALESCE(
							                                r.rfi_description,
							                                ''
							                            ),
							                            ' ',
							                            ''
							                        ),
							                        ','
							                    )
							                ) AS selected_description(description_id)
							                WHERE selected_description.description_id =
							                      CAST(:qualityOrSafetyId AS TEXT)
							            )
							        )
							        /*
							         * ROLE ACCESS
							         */
							        AND (
							                :accessType = 'ADMIN'
							                OR (
							                    :accessType = 'DATA_ADMIN'
							                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
							                )
							                OR (
							                    :accessType = 'PERMISSION'
							                    AND EXISTS (
							                        SELECT 1
							                        FROM user_permissions up
							                        WHERE up.user_id = :userId
							                          AND UPPER(TRIM(up.module_name)) = 'RFI'
							                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
							                          AND (
							                              (
							                                  up.can_create = TRUE
							                                  AND (
							                                      r.created_by_user_id = :userId
							                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
							                                  )
							                              )
							                              OR (
							                                  up.can_inspect = TRUE
							                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
							                              )
							                              OR (
							                                  up.can_verify = TRUE
							                                  AND :userId = ANY(
							                                      string_to_array(
							                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
							                                          ','
							                                      )
							                                  )
							                              )
							                              OR (
																    :accessType <> 'DATA_ADMIN'
																    AND up.can_validate = TRUE
																    AND EXISTS (
																        SELECT 1
																        FROM rfi_validation rv_user
																        WHERE rv_user.rfi_id_fk = r.id
																          AND rv_user.sent_to_user_id = :userId
																    )
															 )
																
							                              OR (
							                                up.can_view = TRUE
							                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
							                            )
							                          )
							                    )
							                )
							            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
										AND (
											    CAST(:rfiId AS BIGINT) IS NULL
											    OR r.id = CAST(:rfiId AS BIGINT)
											)
										    ORDER BY it.item_name
										    """, nativeQuery = true)
										List<ItemFilterDto> getRfiLogItems(
										        @Param("accessType")
										        String accessType,
										        @Param("userId")
										        String userId,
										        @Param("contracts")
										        List<String> contracts,
										        @Param("projectId")
										        String projectId,
										        @Param("contractId")
										        String contractId,
										        @Param("structureType")
										        String structureType,
										        @Param("structureId")
										        Integer structureId,
										        @Param("materialId")
										        String materialId,
										        @Param("rfiCategory")
										        String rfiCategory,
										        @Param("qualityOrSafetyId")
										        Integer qualityOrSafetyId,
										        @Param("filterStatus")
										        String filterStatus,
										        @Param("rfiId") Long rfiId
										);

								// ============================================================
								// QUALITY / SAFETY FILTER
								
								// ============================================================
								
								@Query(value = """
								    SELECT DISTINCT
								        rd.id AS id,
								        INITCAP(
								            LOWER(
								                TRIM(
								                    rd.rfi_description
								                )
								            )
								        ) AS description
								    FROM rfi_data r
								    LEFT JOIN LATERAL (
								        SELECT
								            d.inspection_status,
								            d.ae_remarks
								        FROM rfi_inspection_details d
								        WHERE d.rfi_id_fk = r.id
								          AND d.uploaded_by = 'Engg'
								        ORDER BY d.id DESC
								        LIMIT 1
								    ) ie ON TRUE
								    LEFT JOIN LATERAL (
								        SELECT v.action, v.remarks
								        FROM rfi_validation v
								        WHERE v.rfi_id_fk = r.id
								        ORDER BY v.id DESC
								        LIMIT 1
								    ) rv ON TRUE
								    CROSS JOIN LATERAL (
								        SELECT
								            TRIM(description_id) AS description_id
								        FROM unnest(
								            string_to_array(
								                replace(
								                    COALESCE(
								                        r.rfi_description,
								                        ''
								                    ),
								                    ' ',
								                    ''
								                ),
								                ','
								            )
								        ) AS description_id
								    ) selected_description
								    INNER JOIN rfi_description rd
								        ON rd.id::text =
								           selected_description.description_id
								    WHERE
								        /*
								         * Only Quality / Safety descriptions
								         */
								        LOWER(
								            TRIM(
								                rd.rfi_description
								            )
								        ) IN (
								            'quality',
								            'safety'
								        )
								        /*
								         * RFI CATEGORY
								         */
								        AND (
								            NULLIF(
								                CAST(:rfiCategory AS TEXT),
								                ''
								            ) IS NULL
								            OR r.rfi_category::text =
								                NULLIF(
								                    CAST(:rfiCategory AS TEXT),
								                    ''
								                )
								        )
								        /*
								         * PROJECT
								         */
								        AND (
								            NULLIF(
								                CAST(:projectId AS TEXT),
								                ''
								            ) IS NULL
								            OR r.project_id =
								                NULLIF(
								                    CAST(:projectId AS TEXT),
								                    ''
								                )
								        )
								        /*
								         * CONTRACT
								         */
								        AND (
								            NULLIF(
								                CAST(:contractId AS TEXT),
								                ''
								            ) IS NULL
								            OR r.contract_id =
								                NULLIF(
								                    CAST(:contractId AS TEXT),
								                    ''
								                )
								        )
								        /*
								         * STRUCTURE TYPE
								         */
								        AND (
								            NULLIF(
								                CAST(:structureType AS TEXT),
								                ''
								            ) IS NULL
								            OR r.structure_type =
								                NULLIF(
								                    CAST(:structureType AS TEXT),
								                    ''
								                )
								        )
								        /*
								         * STRUCTURE
								         */
								        AND (
								            :structureId IS NULL
								            OR r.structure_id =
								                :structureId
								        )
								        /*
								         * ITEM
								         */
								        AND (
								            :itemId IS NULL
								            OR r.item =
								                :itemId
								        )
								        /*
								         * MATERIAL
								         */
								        AND (
								            NULLIF(
								                CAST(:materialId AS TEXT),
								                ''
								            ) IS NULL
								            OR NULLIF(
								                CAST(:materialId AS TEXT),
								                ''
								            ) = ANY(
								                string_to_array(
								                    replace(
								                        COALESCE(
								                            r.material,
								                            ''
								                        ),
								                        ' ',
								                        ''
								                    ),
								                    ','
								                )
								            )
								        )
								        /*
								         * ROLE ACCESS
								         */
								        AND (
								                :accessType = 'ADMIN'
								                OR (
								                    :accessType = 'DATA_ADMIN'
								                    AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                )
								                OR (
								                    :accessType = 'PERMISSION'
								                    AND EXISTS (
								                        SELECT 1
								                        FROM user_permissions up
								                        WHERE up.user_id = :userId
								                          AND UPPER(TRIM(up.module_name)) = 'RFI'
								                          AND UPPER(TRIM(up.permission_type)) = UPPER(TRIM(r.rfi_category::text))
								                          AND (
								                              (
								                                  up.can_create = TRUE
								                                  AND (
								                                      r.created_by_user_id = :userId
								                                      OR LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                                  )
								                              )
								                              OR (
								                                  up.can_inspect = TRUE
								                                  AND LOWER(COALESCE(r.user_id_of_representative, '')) = LOWER(:userId)
								                              )
								                              OR (
								                                  up.can_verify = TRUE
								                                  AND :userId = ANY(
								                                      string_to_array(
								                                          REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
								                                          ','
								                                      )
								                                  )
								                              )
								                             OR (
																    :accessType <> 'DATA_ADMIN'
																    AND up.can_validate = TRUE
																    AND EXISTS (
																        SELECT 1
																        FROM rfi_validation rv_user
																        WHERE rv_user.rfi_id_fk = r.id
																          AND rv_user.sent_to_user_id = :userId
																 )
																 )
								                              OR (
								                                up.can_view = TRUE
								                                AND CAST(r.contract_id AS TEXT) IN (:contracts)
								                            )
								                          )
								                    )
								                )
								            )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
									AND (
										    CAST(:rfiId AS BIGINT) IS NULL
										    OR r.id = CAST(:rfiId AS BIGINT)
										)
									    ORDER BY description
									    """, nativeQuery = true)
									List<QualitySafetyFilterDto> getRfiLogQualitySafetyFilter(
									        @Param("accessType")
									        String accessType,
									        @Param("userId")
									        String userId,
									        @Param("contracts")
									        List<String> contracts,
									        @Param("projectId")
									        String projectId,
									        @Param("contractId")
									        String contractId,
									        @Param("structureType")
									        String structureType,
									        @Param("structureId")
									        Integer structureId,
									        @Param("itemId")
									        Integer itemId,
									        @Param("materialId")
									        String materialId,
									        @Param("rfiCategory")
									        String rfiCategory,
									        @Param("filterStatus")
									        String filterStatus,
									        @Param("rfiId") Long rfiId
									);


					
					
					

								 @Query(value = """
									        SELECT DISTINCT
									        pa.p6_activity_id::text AS "componentId",
									        TRIM(pa.component) AS "componentName"
									        FROM rfi_data r
									        LEFT JOIN LATERAL (
									        SELECT
									        d.inspection_status,
									        d.ae_remarks
									        FROM rfi_inspection_details d
									        WHERE d.rfi_id_fk = r.id
									        AND d.uploaded_by = 'Engg'
									        ORDER BY d.id DESC
									        LIMIT 1
									        ) ie ON TRUE
									        LEFT JOIN LATERAL (
									        SELECT v.action, v.remarks
									        FROM rfi_validation v
									        WHERE v.rfi_id_fk = r.id
									        ORDER BY v.id DESC
									        LIMIT 1
									        ) rv ON TRUE
									        CROSS JOIN LATERAL unnest(
									        string_to_array(
									        REPLACE(COALESCE(r.component, ''), ' ', ''),
									        ','
									        )
									        ) AS selected_component(activity_id)
									        INNER JOIN p6_activities pa
									        ON pa.p6_activity_id::text = selected_component.activity_id
									        WHERE
									        r.rfi_category = 'WORK'
									        AND pa.component IS NOT NULL
									        AND TRIM(pa.component) <> ''
									        AND (
									        NULLIF(CAST(:projectId AS TEXT), '') IS NULL
									        OR r.project_id = NULLIF(CAST(:projectId AS TEXT), '')
									        )
									        AND (
									        NULLIF(CAST(:contractId AS TEXT), '') IS NULL
									        OR r.contract_id = NULLIF(CAST(:contractId AS TEXT), '')
									        )
									        AND (
									        NULLIF(CAST(:structureType AS TEXT), '') IS NULL
									        OR r.structure_type = NULLIF(CAST(:structureType AS TEXT), '')
									        )
									        AND (
									        CAST(:structureId AS INTEGER) IS NULL
									        OR r.structure_id = CAST(:structureId AS INTEGER)
									        )
									        AND (
									        NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
									        OR r.rfi_category::text = NULLIF(CAST(:rfiCategory AS TEXT), '')
									        )
									        /* ELEMENT FILTER - MULTI SELECT */
									        AND (
									        NULLIF(BTRIM(CAST(:elementId AS TEXT)), '') IS NULL
									        OR EXISTS (
									        SELECT 1
									        FROM unnest(string_to_array(REPLACE(COALESCE(r.element, ''), ' ', ''), ',')) AS saved_element(activity_id)
									        WHERE TRIM(saved_element.activity_id) = ANY (
									        SELECT TRIM(selected_element.value)
									        FROM unnest(string_to_array(CAST(:elementId AS TEXT), ',')) AS selected_element(value)
									        )
									        )
									        )
									        /* ROLE ACCESS */
									        AND (
									        :accessType = 'ADMIN'
									        OR (
									        :accessType = 'DATA_ADMIN'
									        AND CAST(r.contract_id AS TEXT) IN (:contracts)
									        )
									        OR (
									        :accessType = 'PERMISSION'
									        AND EXISTS (
									        SELECT 1
									        FROM user_permissions up
									        WHERE up.user_id = :userId
									        AND UPPER(TRIM(up.module_name)) = 'RFI'
									        AND UPPER(TRIM(up.permission_type)) =
									        UPPER(TRIM(r.rfi_category::text))
									        AND (
									        (
									        up.can_create = TRUE
									        AND (
									        r.created_by_user_id = :userId
									        OR LOWER(COALESCE(r.user_id_of_representative, '')) =
									        LOWER(:userId)
									        )
									        )
									        OR (
									        up.can_inspect = TRUE
									        AND LOWER(COALESCE(r.user_id_of_representative, '')) =
									        LOWER(:userId)
									        )
									        OR (
									        up.can_verify = TRUE
									        AND :userId = ANY(
									        string_to_array(
									        REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
									        ','
									        )
									        )
									        )
									        OR (
									        :accessType <> 'DATA_ADMIN'
									        AND up.can_validate = TRUE
									        AND EXISTS (
									        SELECT 1
									        FROM rfi_validation rv_user
									        WHERE rv_user.rfi_id_fk = r.id
									        AND rv_user.sent_to_user_id = :userId
									        )
									        )
									        OR (
									        up.can_view = TRUE
									        AND CAST(r.contract_id AS TEXT) IN (:contracts)
									        )
									        )
									        )
									        )
									        )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    
									   OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
									        AND (
									        CAST(:rfiId AS BIGINT) IS NULL
									        OR r.id = CAST(:rfiId AS BIGINT)
									        )
									        ORDER BY "componentName"
									        """, nativeQuery = true)
									    List<Object[]> getRfiLogComponents(
									            @Param("accessType") String accessType,
									            @Param("userId") String userId,
									            @Param("contracts") List<String> contracts,
									            @Param("projectId") String projectId,
									            @Param("contractId") String contractId,
									            @Param("structureType") String structureType,
									            @Param("structureId") Integer structureId,
									            @Param("rfiCategory") String rfiCategory,
									            @Param("elementId") String elementId,
									            @Param("filterStatus") String filterStatus,
									            @Param("rfiId") Long rfiId
									    );
									        // ============================================================
									        // RFI LOG - ELEMENT FILTER
									        // ============================================================

									        @Query(value = """
									        SELECT DISTINCT
									        pa.p6_activity_id::text AS "elementId",
									        TRIM(pa.component_id) AS "elementName"
									        FROM rfi_data r
									        LEFT JOIN LATERAL (
									        SELECT
									        d.inspection_status,
									        d.ae_remarks
									        FROM rfi_inspection_details d
									        WHERE d.rfi_id_fk = r.id
									        AND d.uploaded_by = 'Engg'
									        ORDER BY d.id DESC
									        LIMIT 1
									        ) ie ON TRUE
									        LEFT JOIN LATERAL (
									        SELECT v.action, v.remarks
									        FROM rfi_validation v
									        WHERE v.rfi_id_fk = r.id
									        ORDER BY v.id DESC
									        LIMIT 1
									        ) rv ON TRUE
									        CROSS JOIN LATERAL unnest(
									        string_to_array(
									        REPLACE(COALESCE(r.element, ''), ' ', ''),
									        ','
									        )
									        ) AS selected_element(activity_id)
									        INNER JOIN p6_activities pa
									        ON pa.p6_activity_id::text = selected_element.activity_id
									        WHERE
									        r.rfi_category = 'WORK'
									        AND pa.component_id IS NOT NULL
									        AND TRIM(pa.component_id) <> ''
									        AND (
									        NULLIF(CAST(:projectId AS TEXT), '') IS NULL
									        OR r.project_id = NULLIF(CAST(:projectId AS TEXT), '')
									        )
									        AND (
									        NULLIF(CAST(:contractId AS TEXT), '') IS NULL
									        OR r.contract_id = NULLIF(CAST(:contractId AS TEXT), '')
									        )
									        AND (
									        NULLIF(CAST(:structureType AS TEXT), '') IS NULL
									        OR r.structure_type = NULLIF(CAST(:structureType AS TEXT), '')
									        )
									        AND (
									        CAST(:structureId AS INTEGER) IS NULL
									        OR r.structure_id = CAST(:structureId AS INTEGER)
									        )
									        AND (
									        NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
									        OR r.rfi_category::text = NULLIF(CAST(:rfiCategory AS TEXT), '')
									        )
									        /* COMPONENT FILTER - MULTI SELECT */
									        AND (
									        NULLIF(BTRIM(CAST(:componentId AS TEXT)), '') IS NULL
									        OR EXISTS (
									        SELECT 1
									        FROM unnest(string_to_array(REPLACE(COALESCE(r.component, ''), ' ', ''), ',')) AS saved_component(activity_id)
									        WHERE TRIM(saved_component.activity_id) = ANY (
									        SELECT TRIM(selected_component.value)
									        FROM unnest(string_to_array(CAST(:componentId AS TEXT), ',')) AS selected_component(value)
									        )
									        )
									        )
									        /* ROLE ACCESS */
									        AND (
									        :accessType = 'ADMIN'
									        OR (
									        :accessType = 'DATA_ADMIN'
									        AND CAST(r.contract_id AS TEXT) IN (:contracts)
									        )
									        OR (
									        :accessType = 'PERMISSION'
									        AND EXISTS (
									        SELECT 1
									        FROM user_permissions up
									        WHERE up.user_id = :userId
									        AND UPPER(TRIM(up.module_name)) = 'RFI'
									        AND UPPER(TRIM(up.permission_type)) =
									        UPPER(TRIM(r.rfi_category::text))
									        AND (
									        (
									        up.can_create = TRUE
									        AND (
									        r.created_by_user_id = :userId
									        OR LOWER(COALESCE(r.user_id_of_representative, '')) =
									        LOWER(:userId)
									        )
									        )
									        OR (
									        up.can_inspect = TRUE
									        AND LOWER(COALESCE(r.user_id_of_representative, '')) =
									        LOWER(:userId)
									        )
									        OR (
									        up.can_verify = TRUE
									        AND :userId = ANY(
									        string_to_array(
									        REPLACE(COALESCE(r.assigned_person_userid, ''), ' ', ''),
									        ','
									        )
									        )
									        )
									        OR (
									        :accessType <> 'DATA_ADMIN'
									        AND up.can_validate = TRUE
									        AND EXISTS (
									        SELECT 1
									        FROM rfi_validation rv_user
									        WHERE rv_user.rfi_id_fk = r.id
									        AND rv_user.sent_to_user_id = :userId
									        )
									        )
									        OR (
									        up.can_view = TRUE
									        AND CAST(r.contract_id AS TEXT) IN (:contracts)
									        )
									        )
									        )
									        )
									        )
									/*
									 * ==========================
									 * FILTER STATUS
									 * ==========================
									 */
									AND (
									    CAST(:filterStatus AS TEXT) IS NULL
									    OR CAST(:filterStatus AS TEXT) = ''
									    OR (
											    'REOPENED' = ANY(
											        string_to_array(
											            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
											            ','
											        )
											    )
											    AND r.is_reopened = TRUE
											    AND r.status NOT IN (
											        'INSPECTION_DONE',
											        'CANCELLED',
											        'DELETED',
											        'REJECTED'
											    )
											)
									
									    OR (
									        'APPROVED' = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									        AND UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'ACCEPTED'
									        AND r.status = 'INSPECTION_DONE'
									    )
									
										OR (
										    'REJECTED' = ANY(
										        string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
										    )
										    AND (
										        (
										            UPPER(TRIM(COALESCE(ie.inspection_status, ''))) = 'REJECTED'
										            AND r.status = 'INSPECTION_DONE'
										        )
										        OR r.status = 'REJECTED'
										    )
										)
									
										OR (
										    'CLOSED' = ANY(
										        string_to_array(
										            REPLACE(CAST(:filterStatus AS TEXT), ' ', ''),
										            ','
										        )
										    )
										    AND (
										        r.status = 'REJECTED'
										        OR (
										            r.status = 'INSPECTION_DONE'
										            AND EXISTS (
										                SELECT 1
										                FROM rfi_inspection_details d
										                WHERE d.rfi_id_fk = r.id
										            )
										        )
										    )
										)
									
									    OR (
									        NOT (
									            'APPROVED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'REJECTED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									            OR 'CLOSED' = ANY(
									                string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									            )
									        )
									        AND r.status = ANY(
									            string_to_array(REPLACE(CAST(:filterStatus AS TEXT), ' ', ''), ',')
									        )
									    )
									)
									        AND (
									        CAST(:rfiId AS BIGINT) IS NULL
									        OR r.id = CAST(:rfiId AS BIGINT)
									        )
									        ORDER BY "elementName"
									        """, nativeQuery = true)
									    List<Object[]> getRfiLogElements(
									            @Param("accessType") String accessType,
									            @Param("userId") String userId,
									            @Param("contracts") List<String> contracts,
									            @Param("projectId") String projectId,
									            @Param("contractId") String contractId,
									            @Param("structureType") String structureType,
									            @Param("structureId") Integer structureId,
									            @Param("rfiCategory") String rfiCategory,
									            @Param("componentId") String componentId,
									            @Param("filterStatus") String filterStatus,
									            @Param("rfiId") Long rfiId
									    );

				
										
									    @Query(value = """
									            SELECT * FROM (
									                SELECT DISTINCT ON (a.schedule_code_desc, a.serial_no, a.item_code)
									                    a.id                  AS "itemId",
									                    a.loa_schedule_id     AS "scheduleId",
									                    a.schedule_code_desc  AS "scheduleName",
									                    a.serial_no           AS "serialNo",
									                    a.item_description    AS "description",
									                    a.item_code           AS "code",
									                    a.item_qty            AS "quantity",
									                    a.qty_unit            AS "unit"
									                FROM boq_accepted_loa a
									                WHERE a.contract_id = :contractId
									                  AND COALESCE(a.is_active, TRUE) = TRUE
									                  AND NULLIF(TRIM(a.item_code), '') IS NOT NULL
									                ORDER BY a.schedule_code_desc, a.serial_no, a.item_code,
									                         (NULLIF(TRIM(a.item_description), '') IS NULL),
									                         a.id
									            ) t
									            ORDER BY t."itemId"
									            """, nativeQuery = true)
									    List<BillItemDTO> findBoqItemsByContractId(@Param("contractId") String contractId);		
						
}