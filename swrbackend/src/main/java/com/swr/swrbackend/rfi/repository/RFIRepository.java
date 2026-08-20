package com.swr.swrbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.constants.EnumRfiStatus;
import com.swr.swrbackend.rfi.constants.RfiCategory;
import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.ContractInfoProjection;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.InspectionItemProjection;
import com.swr.swrbackend.rfi.dto.InspectionSubCategoryProjection;
import com.swr.swrbackend.rfi.dto.InspectionTypeProjection;
import com.swr.swrbackend.rfi.dto.ItemFilterDto;
import com.swr.swrbackend.rfi.dto.MaterialFilterDto;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiDetailsLogDTO;
import com.swr.swrbackend.rfi.dto.RfiListDTO;
import com.swr.swrbackend.rfi.dto.RfiLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFetchDTO;
import com.swr.swrbackend.rfi.dto.RfiReportDTO;
import com.swr.swrbackend.rfi.dto.RfiStatusProjection;
import com.swr.swrbackend.rfi.dto.StructureFilterDto;
import com.swr.swrbackend.rfi.dto.StructureTypeFilterDto;
import com.swr.swrbackend.rfi.entity.RFI;

import jakarta.transaction.Transactional;

@Repository
public interface RFIRepository extends JpaRepository<RFI, Long> {
	@Query(value = "SELECT * FROM rfi_data WHERE id = :id", nativeQuery = true)
	Optional<RFI> findById(Long id);

	@Query("SELECT r FROM RFI r WHERE r.rfi_Id = :rfiId")
	Optional<RFI> findByRfiId(@Param("rfiId") String rfiId);
	
	


	
	
	// ===================== FILTERED RFI LIST =====================

	// ===================== FILTERED RFI LIST =====================

	@Query(value = """
	    SELECT
	        r.id AS id,
	        r.rfi_id AS rfi_Id,
	        r.rfi_category::text AS rfiCategory,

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
	        c.contract_name AS contractName,

	        TO_CHAR(
	            r.date_of_submission,
	            'DD-MM-YYYY'
	        ) AS dateOfSubmission,

	        TO_CHAR(
	            r.date_of_inspection,
	            'DD-MM-YYYY'
	        ) AS dateOfInspection,

	        TO_CHAR(
	            r.time_of_inspection,
	            'HH24:MI'
	        ) AS timeOfInspection,

	        TO_CHAR(
	            (
	                ico.inspection_date
	                + ico.time_of_inspection
	            ),
	            'DD-MM-YYYY HH24:MI'
	        ) AS contractorSubmittedOn,

	        ico.inspection_status AS inspectionStatus,

	        r.status AS status,

	        ic.test_insite_lab AS approvalStatus,

	        rv.action AS validationStatus,

	        r.action AS action,

	        m.measurement_type AS measurementType,

	        m.total_qty AS totalQty,

	        ico.post_test_report_path AS testResCon,

	        ic.post_test_report_path AS testResEngg

	    FROM rfi_data r

	    LEFT JOIN project p
	        ON r.project_id = p.project_id

	    LEFT JOIN contract c
	        ON r.contract_id = c.contract_id

	    LEFT JOIN structure s
	        ON r.structure_id = s.structure_id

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

	    LEFT JOIN LATERAL (
	        SELECT
	            d.site_image,
	            d.inspection_status,
	            d.post_test_report_path,
	            d.inspection_date,
	            d.time_of_inspection
	        FROM rfi_inspection_details d
	        WHERE d.rfi_id_fk = r.id
	          AND d.uploaded_by != 'Engg'
	        ORDER BY d.id DESC
	        LIMIT 1
	    ) ico
	        ON TRUE

	    LEFT JOIN LATERAL (
	        SELECT
	            d.site_image,
	            d.test_insite_lab,
	            d.post_test_report_path
	        FROM rfi_inspection_details d
	        WHERE d.rfi_id_fk = r.id
	          AND d.uploaded_by = 'Engg'
	        ORDER BY d.id DESC
	        LIMIT 1
	    ) ic
	        ON TRUE

	    LEFT JOIN measurements m
	        ON r.id = m.rfi_id_fk

	    LEFT JOIN LATERAL (
	        SELECT
	            v.action
	        FROM rfi_validation v
	        WHERE v.rfi_id_fk = r.id
	        ORDER BY v.id DESC
	        LIMIT 1
	    ) rv
	        ON TRUE

	    WHERE
	        (r.is_deleted = false OR r.is_deleted IS NULL)

	        AND (
	            :requestedFormName IS NULL
	            OR :requestedFormName = ''
	            OR :requestedFormName <> 'Inspection'
	            OR (
	                r.status != 'INSPECTION_DONE'
	                AND r.status != 'CANCELLED'
	            )
	        )

	        AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND r.user_id_of_representative = :userId
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	        )

	        AND (
	            :projectId IS NULL
	            OR :projectId = ''
	            OR r.project_id = :projectId
	        )

	        AND (
	            :contractId IS NULL
	            OR :contractId = ''
	            OR r.contract_id = :contractId
	        )

	        AND (
	            :structureId IS NULL
	            OR r.structure_id = :structureId
	        )

	        AND (
	            :structureType IS NULL
	            OR :structureType = ''
	            OR r.structure_type = :structureType
	        )

	        AND (
	            :itemId IS NULL
	            OR r.item = :itemId
	        )

	        AND (
	            :materialId IS NULL
	            OR :materialId = ''
	            OR :materialId = ANY(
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
	            :rfiCategory IS NULL
	            OR :rfiCategory = ''
	            OR UPPER(r.rfi_category::text) =
	               UPPER(:rfiCategory)
	        )

	        AND (
	            :filterStatus IS NULL
	            OR :filterStatus = ''
	            OR (
	                (
	                    'RESCHEDULED' = ANY(
	                        string_to_array(
	                            replace(:filterStatus, ' ', ''),
	                            ','
	                        )
	                    )
	                    AND r.status = 'RESCHEDULED'
	                )

	                OR

	                (
	                    'APPROVED' = ANY(
	                        string_to_array(
	                            replace(:filterStatus, ' ', ''),
	                            ','
	                        )
	                    )
	                    AND ic.test_insite_lab = 'Accepted'
	                    AND (
	                        rv.action IS NULL
	                        OR rv.action = 'APPROVED'
	                    )
	                    AND r.status = 'INSPECTION_DONE'
	                )

	                OR

	                (
	                    'REJECTED' = ANY(
	                        string_to_array(
	                            replace(:filterStatus, ' ', ''),
	                            ','
	                        )
	                    )
	                    AND (
	                        (
	                            ic.test_insite_lab = 'Rejected'
	                            AND rv.action IS NULL
	                        )
	                        OR
	                        (
	                            (
	                                ic.test_insite_lab = 'Rejected'
	                                OR ic.test_insite_lab = 'Accepted'
	                            )
	                            AND rv.action = 'REJECTED'
	                        )
	                    )
	                    AND r.status = 'INSPECTION_DONE'
	                )

	                OR

	                (
	                    'CLOSED' = ANY(
	                        string_to_array(
	                            replace(:filterStatus, ' ', ''),
	                            ','
	                        )
	                    )
	                    AND r.status = 'INSPECTION_DONE'
	                )

	                OR

	                (
	                    r.status = ANY(
	                        string_to_array(
	                            replace(:filterStatus, ' ', ''),
	                            ','
	                        )
	                    )
	                )
	            )
	        )

	    ORDER BY r.created_at DESC
	    """, nativeQuery = true)
	List<RfiListDTO> findFilteredRfis(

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

	        @Param("structureType")
	        String structureType,

	        @Param("itemId")
	        Integer itemId,

	        @Param("materialId")
	        String materialId,

	        @Param("rfiCategory")
	        String rfiCategory,

	        @Param("filterStatus")
	        String filterStatus,

	        @Param("requestedFormName")
	        String requestedFormName);
	
	
	
	
	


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

	@Query(value = "SELECT COUNT(id) FROM rfi_data where is_deleted !=1 ", nativeQuery = true)
	int countOfAllRfiCreatedSoFar();
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.dy_hod_user_id = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		int countByDyHodUserId(@Param("userId") String userId);
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE (r.is_deleted = 0 OR r.is_deleted IS NULL)
		      AND r.contract_id IN (:contracts)
		    """, nativeQuery = true)
		int rfiCountContractor(@Param("contracts") List<String> contracts);
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		int countByAssignedPersonUserId(@Param("userId") String userId);
	
	
	int countByCreatedBy(String createdBy);

	@Query(value = "SELECT r.id, r.status , i.test_insite_lab as ApprovalStatus FROM rfi_data r \r\n"
			+ "left join rfi_inspection_details i \r\n" + "on r.id = i.rfi_id_fk and uploaded_by = 'Engg'\r\n"
			+ "WHERE r.id = :id", nativeQuery = true)
	Optional<RfiStatusProjection> findStatusById(@Param("id") Long id);

		@Query(value = """
		    SELECT
		        r.rfi_category AS rfiCatgory,
		        r.rfi_id,
		        r.id,
		        rv.id,
		        rv.action AS status,
		        rv.remarks AS remarks,
		        rv.validation_authority AS valdationAuth,
		        rv.comment,
		        r.project_name AS projectName,
		        r.contract_short_name AS contractName

		    FROM rfi_data r

		    RIGHT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk

		    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

		      AND (
		            :projectId IS NULL
		            OR :projectId = ''
		            OR r.project_id = :projectId
		          )

		      AND (
		            :contractId IS NULL
		            OR :contractId = ''
		            OR r.contract_id = :contractId
		          )

		      AND (
		            :rfiCategory IS NULL
		            OR :rfiCategory = ''
		            OR r.rfi_category::text = :rfiCategory
		          )

		    ORDER BY rv.sent_for_validation_at DESC
		    """, nativeQuery = true)
		List<GetRfiDTO> getRfiValidationsItAdmin(
		        @Param("projectId") String projectId,
		        @Param("contractId") String contractId,
		        @Param("rfiCategory") String rfiCategory);
	
	
	
	@Query(value = """
		    SELECT
		        r.rfi_category AS rfiCatgory,
		        r.rfi_id,
		        r.id,
		        rv.id,
		        rv.action AS status,
		        rv.remarks AS remarks,
		        rv.validation_authority AS valdationAuth,
		        rv.comment,
		        r.project_name AS projectName,
		        r.contract_short_name AS contractName

		    FROM rfi_data r

		    RIGHT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk

		    WHERE r.dy_hod_user_id = :userId

		      AND (r.is_deleted = false OR r.is_deleted IS NULL)

		      AND (
		            :projectId IS NULL
		            OR :projectId = ''
		            OR r.project_id = :projectId
		          )

		      AND (
		            :contractId IS NULL
		            OR :contractId = ''
		            OR r.contract_id = :contractId
		          )

		      AND (
		            :rfiCategory IS NULL
		            OR :rfiCategory = ''
		            OR r.rfi_category::text = :rfiCategory
		          )

		    ORDER BY rv.sent_for_validation_at DESC
		    """, nativeQuery = true)
		List<GetRfiDTO> getRfiValidationsDyHod(
		        @Param("userId") String userId,
		        @Param("projectId") String projectId,
		        @Param("contractId") String contractId,
		        @Param("rfiCategory") String rfiCategory);
	
	
	
	@Query(value = """
		    SELECT
		        r.rfi_category AS rfiCatgory,
		        r.rfi_id,
		        r.id,
		        rv.id,
		        rv.action AS status,
		        rv.remarks AS remarks,
		        rv.validation_authority AS valdationAuth,
		        rv.comment,
		        r.project_name AS projectName,
		        r.contract_short_name AS contractName

		    FROM rfi_data r

		    RIGHT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk

		    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')

		      AND (r.is_deleted = false OR r.is_deleted IS NULL)

		      AND (
		            :projectId IS NULL
		            OR :projectId = ''
		            OR r.project_id = :projectId
		          )

		      AND (
		            :contractId IS NULL
		            OR :contractId = ''
		            OR r.contract_id = :contractId
		          )

		      AND (
		            :rfiCategory IS NULL
		            OR :rfiCategory = ''
		            OR r.rfi_category::text = :rfiCategory
		          )

		    ORDER BY rv.sent_for_validation_at DESC
		    """, nativeQuery = true)
		List<GetRfiDTO> getRfiValidationsAssignedBy(
		        @Param("userId") String userId,
		        @Param("projectId") String projectId,
		        @Param("contractId") String contractId,
		        @Param("rfiCategory") String rfiCategory);
	
	
	
	
	

//	@Query(value = """
//	        SELECT r.rfi_id,
//	               r.id,
//	               rv.id,
//	               rv.action AS status,
//	               rv.remarks AS remarks,
//	               rv.validation_authority AS valdationAuth,
//	               rv.comment
//	        FROM rfi_data r
//	        JOIN rfi_validation rv
//	            ON r.id = rv.rfi_id_fk
//	        WHERE (r.is_deleted = 0 OR r.is_deleted IS NULL)
//	          AND r.contract_id IN (:contracts)
//	        ORDER BY rv.sent_for_validation_at DESC
//	        """, nativeQuery = true)
//	List<GetRfiDTO> getRfiValidationsEnggAuthority(@Param("contracts") List<String> contracts);


	@Query(value = """
		    SELECT
		      -- RFI base fields
		      MAX(r.consultant) AS consultant,
		      MAX(r.contract_short_name) AS contract,
		      MAX(r.created_by) AS contractor,
		      MAX(r.contract_id) AS "contractId",
		      MAX(r.rfi_id) AS "rfiId",
		      MAX(r.status) AS "rfiStatus",
		      MAX(
		          CONCAT(
		              TO_CHAR(ico.inspection_date, 'MM-DD-YYYY'),
		              ' ',
		              TO_CHAR(ico.time_of_inspection, 'HH24:MI')
		          )
		      ) AS "conInspectedOn",

		      MAX(
		          CONCAT(
		              TO_CHAR(ic.inspection_date, 'MM-DD-YYYY'),
		              ' ',
		              TO_CHAR(ic.time_of_inspection, 'HH24:MI')
		          )
		      ) AS "enggInspectedOn",
		      MAX(ico.location) AS location,
		      MAX(TO_CHAR(r.date_of_inspection, 'MM-DD-YYYY')) AS "proposedInspectionDate",
		      MAX(TO_CHAR(r.time_of_inspection, 'HH24:MI')) AS "proposedInspectionTime",

		      -- Description
		      MAX(r.rfi_description) AS "rfiDescription",
		      MAX(r.enclosures) AS enclosures,
		      MAX(r.name_of_representative) AS "contractorRepresentative",
		      MAX(r.assigned_person_client) AS "clientRepresentative",
		      MAX(r.description) AS "descriptionByContractor",

		      -- Validation
		      MAX(v.action) AS "validationStatus",
		      MAX(v.remarks) AS remarks,
		      MAX(v.comment) AS "validationComments",
		      -- Inspection details by role
		      MAX(ic.selfie_path) AS "selfieClient",
		      MAX(ico.selfie_path) AS "selfieContractor",
		      MAX(ic.site_image) AS "imagesUploadedByClient",
		      MAX(ico.site_image) AS "imagesUploadedByContractor",
		      MAX(ic.test_insite_lab) AS "testStatus",
		      MAX(ico.test_site_documents) AS "testSiteDocumentsContractor",
		      MAX(ico.post_test_report_path) AS "testResultContractor",
		      MAX(ic.post_test_report_path) AS "testResultEngineer",
		      MAX(ico.supporting_documents) AS "conSupportFilePaths",
		      MAX(ic.supporting_documents) AS "enggSupportFilePaths",
		      MAX(ua.attachmentData) AS "attachmentData"
		    FROM rfi_data r
		      LEFT JOIN rfi_inspection_details ic
		        ON r.id = ic.rfi_id_fk AND ic.uploaded_by = 'Engg'
		      LEFT JOIN rfi_inspection_details ico
		        ON r.id = ico.rfi_id_fk AND ico.uploaded_by != 'Engg'
		      LEFT JOIN (
		            SELECT v1.*
		            FROM rfi_validation v1
		            INNER JOIN (
		                SELECT rfi_id_fk, MAX(validated_on) AS max_validated_on
		                FROM rfi_validation
		                GROUP BY rfi_id_fk
		            ) v2
		            ON v1.rfi_id_fk = v2.rfi_id_fk
		            AND v1.validated_on = v2.max_validated_on
		        ) v ON v.rfi_id_fk = r.id
		      LEFT JOIN rfi_enclosure re
		        ON re.rfi_id_fk = r.id
		      LEFT JOIN (
		        SELECT rfi_id_fk,
		               STRING_AGG(
		                 CONCAT(file_name, '::', REPLACE(COALESCE(description,''),'::',''), '##'),
		                 '||' ORDER BY id
		               ) AS attachmentData
		        FROM rfi_attachments
		        GROUP BY rfi_id_fk
		    ) ua ON ua.rfi_id_fk = r.id
		    WHERE r.id = :id
		    GROUP BY r.id
		    """, nativeQuery = true)
		List<RfiReportDTO> getRfiReportDetails(@Param("id") long id);

	@Query(value = """
		    SELECT
		        MAX(r.project_name) AS project,
		        MAX(r.contract_short_name) AS contract,
		        MAX(r.contract_id) AS "contractId",
		        MAX(r.structure_type) AS "structureType",
		        MAX(r.structure) AS structure,
		        MAX(r.component) AS component,
		        MAX(r.element) AS element,
		        MAX(r.activity) AS activity,
		        MAX(r.rfi_description) AS "rfiDescription",
		        MAX(r.action) AS action,
		        MAX(r.type_of_rfi) AS "typeOfRfi",
		        MAX(r.name_of_representative) AS "contractorRepresentative",
		        MAX(r.created_by) AS contractor,
		        MAX(r.enclosures) AS enclosures,
		        MAX(r.rfi_id) AS "rfiId",
		        MAX(r.status) AS "rfiStatus",
		        MAX(r.description) AS "descriptionByContractor",
		        MAX(TO_CHAR(r.date_of_submission, 'YYYY-MM-DD')) AS "dateOfCreation",
		        MAX(TO_CHAR(ico.inspection_date, 'YYYY-MM-DD')) AS "conInspDate",
		        MAX(TO_CHAR(r.date_of_inspection, 'YYYY-MM-DD')) AS "proposedDateOfInspection",
		        MAX(TO_CHAR(ic.inspection_date, 'YYYY-MM-DD')) AS "enggInspDate",
		        MAX(TO_CHAR(r.time_of_inspection, 'HH24:MI:SS')) AS "proposedInspectionTime",
		        MAX(TO_CHAR(ico.time_of_inspection, 'HH24:MI:SS')) AS "conInspTime",
		        MAX(r.dy_hod_user_id) AS "dyHodUserId",
		        MAX(r.assigned_person_client) AS "clientRepresentative",
		        MAX(r.client_department) AS "clientDepartment",
		        MAX(ico.location) AS "conLocation",
		        MAX(ic.location) AS "clientLocation",
		        MAX(ico.chainage) AS chainage,
		        MAX(v.action) AS "validationStatus",
		        MAX(v.remarks) AS remarks,
		        MAX(v.comment) AS "validationComments",
		        MAX(ic.selfie_path) AS "selfieClient",
		        MAX(ico.selfie_path) AS "selfieContractor",
		        MAX(ic.site_image) AS "imagesUploadedByClient",
		        MAX(ico.site_image) AS "imagesUploadedByContractor",
		        MAX(ico.inspection_status) AS "typeOfTest",
		        MAX(ic.test_insite_lab) AS "testStatus",
		        MAX(ic.ae_remarks) AS "engineerRemarks",
		        MAX(ico.test_site_documents) AS "testSiteDocumentsContractor",
		        MAX(ico.post_test_report_path) AS "testResultContractor",
		        MAX(ic.post_test_report_path) AS "testResultEngineer",
		        NULL AS "dyHodUserName",
		        MAX(ico.supporting_documents) AS "conSupportFilePaths",
		        MAX(ic.supporting_documents) AS "enggSupportFilePaths",
		        MAX(ua.attachmentData) AS "attachmentData"
		    FROM rfi_data r
		    LEFT JOIN rfi_inspection_details ic
		        ON r.id = ic.rfi_id_fk AND ic.uploaded_by = 'Engg'
		    LEFT JOIN rfi_inspection_details ico
		        ON r.id = ico.rfi_id_fk AND ico.uploaded_by != 'Engg'
		    LEFT JOIN (
		        SELECT v1.*
		        FROM rfi_validation v1
		        INNER JOIN (
		            SELECT rfi_id_fk, MAX(validated_on) AS max_validated_on
		            FROM rfi_validation
		            GROUP BY rfi_id_fk
		        ) v2
		        ON v1.rfi_id_fk = v2.rfi_id_fk
		        AND v1.validated_on = v2.max_validated_on
		    ) v ON v.rfi_id_fk = r.id
		    LEFT JOIN rfi_enclosure re ON re.rfi_id_fk = r.id
		    LEFT JOIN (
		        SELECT rfi_id_fk,
		               STRING_AGG(
		                 CONCAT(file_name, '::', REPLACE(COALESCE(description,''),'::',''), '##'),
		                 '||' ORDER BY id
		               ) AS attachmentData
		        FROM rfi_attachments
		        GROUP BY rfi_id_fk
		    ) ua ON ua.rfi_id_fk = r.id
		    WHERE r.id = :id
		    GROUP BY r.id
		    """, nativeQuery = true)
		List<RfiDetailsLogDTO> getRfiReportDetailsRfiLog(@Param("id") long id);
	
	

	@Query(value = """
		    SELECT
		        r.id AS id,

		        MAX(r.rfi_id) AS rfi_id,

		        MAX(r.rfi_category::text) AS rfi_category,

		        MAX(s.structure) AS structure,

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
		                ic.inspection_date,
		                'DD-MM-YYYY'
		            )
		        ) AS con_responded_date,

		        MAX(
		            TO_CHAR(
		                ie.inspection_date,
		                'DD-MM-YYYY'
		            )
		        ) AS engg_responded_date,

		        MAX(ie.test_insite_lab) AS engg_approval,

		        MAX(r.status) AS status,

		        MAX(r.e_sign_status) AS e_status,

		        MAX(
		            COALESCE(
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

		        MAX(r.txn_id) AS txn_id

		    FROM rfi_data r

		    /*
		     * ============================
		     * STRUCTURE
		     * ============================
		     */
		    LEFT JOIN structure s
		        ON r.structure_id = s.structure_id

		    /*
		     * ============================
		     * REPRESENTATIVE
		     * ============================
		     *
		     * user_id is VARCHAR.
		     * r.user_id_of_representative
		     * contains one user ID.
		     */
		    LEFT JOIN "user" rep
		        ON rep.user_id = r.user_id_of_representative

		    /*
		     * ============================
		     * ASSIGNED PERSONS
		     * ============================
		     *
		     * r.assigned_person_userid:
		     *
		     * 1001,1005,1020
		     *
		     * Resolve IDs dynamically from
		     * user table.
		     */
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

		    /*
		     * ============================
		     * RFI DESCRIPTION
		     * ============================
		     *
		     * r.rfi_description contains
		     * comma-separated IDs.
		     *
		     * Example:
		     * 1,3,5
		     */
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
		        )
		    ) rdesc
		        ON TRUE

		    /*
		     * ============================
		     * CONTRACTOR INSPECTION
		     * ============================
		     */
		    LEFT JOIN LATERAL (
		        SELECT
		            d.inspection_date
		        FROM rfi_inspection_details d
		        WHERE d.rfi_id_fk = r.id
		          AND d.uploaded_by != 'Engg'
		        ORDER BY d.id DESC
		        LIMIT 1
		    ) ic
		        ON TRUE

		    /*
		     * ============================
		     * ENGINEER INSPECTION
		     * ============================
		     */
		    LEFT JOIN LATERAL (
		        SELECT
		            d.inspection_date,
		            d.test_insite_lab,
		            d.ae_remarks
		        FROM rfi_inspection_details d
		        WHERE d.rfi_id_fk = r.id
		          AND d.uploaded_by = 'Engg'
		        ORDER BY d.id DESC
		        LIMIT 1
		    ) ie
		        ON TRUE

		    /*
		     * ============================
		     * LATEST VALIDATION
		     * ============================
		     */
		    LEFT JOIN LATERAL (
		        SELECT
		            v.action,
		            v.remarks
		        FROM rfi_validation v
		        WHERE v.rfi_id_fk = r.id
		        ORDER BY v.id DESC
		        LIMIT 1
		    ) rv
		        ON TRUE

		    WHERE
		        (
		            r.is_deleted = false
		            OR r.is_deleted IS NULL
		        )

		        /*
		         * ============================
		         * ROLE ACCESS
		         * ============================
		         */
		        AND (
		            :accessType = 'ADMIN'

		            OR (
		                :accessType = 'DYHOD'
		                AND r.dy_hod_user_id = :userId
		            )

		            OR (
		                :accessType = 'CONTRACTOR'
		                AND r.contract_id IN (:contracts)
		            )

		            OR (
		                :accessType = 'ENGINEER'
		                AND r.assigned_person_userid LIKE
		                    CONCAT('%', :userId, '%')
		            )

		            OR (
		                :accessType = 'REPRESENTATIVE'
		                AND LOWER(
		                    r.user_id_of_representative
		                ) = LOWER(:userId)
		            )

		            OR (
		                :accessType = 'CREATED_BY'
		                AND r.created_by_user_id = :userId
		            )
		        )

		        /*
		         * ============================
		         * PROJECT
		         * ============================
		         */
		        AND (
		            CAST(:projectId AS TEXT) IS NULL
		            OR CAST(:projectId AS TEXT) = ''
		            OR r.project_id = CAST(:projectId AS TEXT)
		        )

		        /*
		         * ============================
		         * CONTRACT
		         * ============================
		         */
		        AND (
		            CAST(:contractId AS TEXT) IS NULL
		            OR CAST(:contractId AS TEXT) = ''
		            OR r.contract_id = CAST(:contractId AS TEXT)
		        )

		        /*
		         * ============================
		         * STRUCTURE
		         * ============================
		         */
		        AND (
		            CAST(:structureId AS INTEGER) IS NULL
		            OR r.structure_id = CAST(:structureId AS INTEGER)
		        )

		        /*
		         * ============================
		         * STRUCTURE TYPE
		         * ============================
		         */
		        AND (
		            CAST(:structureType AS TEXT) IS NULL
		            OR CAST(:structureType AS TEXT) = ''
		            OR r.structure_type = CAST(:structureType AS TEXT)
		        )

		        /*
		         * ============================
		         * ITEM
		         * ============================
		         */
		        AND (
		            CAST(:itemId AS INTEGER) IS NULL
		            OR r.item = CAST(:itemId AS INTEGER)
		        )

		        /*
		         * ============================
		         * MATERIAL
		         * ============================
		         */
		        AND (
		            CAST(:materialId AS TEXT) IS NULL
		            OR CAST(:materialId AS TEXT) = ''
		            OR CAST(:materialId AS TEXT) = ANY(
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
		         * ============================
		         * RFI CATEGORY
		         * ============================
		         */
		        AND (
		            CAST(:rfiCategory AS TEXT) IS NULL
		            OR CAST(:rfiCategory AS TEXT) = ''
		            OR r.rfi_category::text =
		                CAST(:rfiCategory AS TEXT)
		        )

		    GROUP BY r.id

		    ORDER BY MAX(r.created_at) DESC

		    """, nativeQuery = true)
		List<RfiLogDTO> findFilteredRfiLogs(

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

		        @Param("structureType")
		        String structureType,

		        @Param("itemId")
		        Integer itemId,

		        @Param("materialId")
		        String materialId,

		        @Param("rfiCategory")
		        String rfiCategory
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
			JOIN rfi_inspection_details i 
			    ON r.id = i.rfi_id_fk 
			    AND i.uploaded_by = 'engg'
			LEFT JOIN rfi_validation rv 
			    ON r.id = rv.rfi_id_fk
			WHERE 
			    (i.test_insite_lab = 'rejected' 
			     OR rv.action = 'rejected')
			AND r.is_deleted = 0 
			AND r.status = 'INSPECTION_DONE'
			""", nativeQuery = true)
			long countRejectedInspections();




	@Query(value = " SELECT COUNT(DISTINCT r.id)\r\n"
			+ "FROM rfi_data r\r\n"
			+ "JOIN rfi_inspection_details i \r\n"
			+ "    ON r.id = i.rfi_id_fk \r\n"
			+ "    AND i.uploaded_by = 'engg'\r\n"
			+ "LEFT JOIN rfi_validation rv \r\n"
			+ "    ON r.id = rv.rfi_id_fk\r\n"
			+ "WHERE \r\n"
			+ "    i.test_insite_lab = 'accepted'\r\n"
			+ "    AND (rv.action = 'approved' OR rv.action IS NULL)\r\n"
			+ "    AND r.is_deleted = 0\r\n"
			+ "    AND r.status = 'INSPECTION_DONE';\r\n"
			+ "", nativeQuery = true)
	long countAcceptedInspections();
	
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
		      AND i.test_insite_lab = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND i.test_insite_lab = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND (i.test_insite_lab = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByAssignedTo(
		        @Param("userId") String userId);
	
	
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    LEFT JOIN rfi_validation rv
		        ON r.id = rv.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND (i.test_insite_lab = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByDyHod(
		        @Param("userId") String userId);


	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countClosedInspectionsByAssignedTo(
		        @Param("userId") String userId);
	
	
	//For DyHod
	
	
	@Query(value = """
		    SELECT COUNT(DISTINCT r.id)
		    FROM rfi_data r
		    JOIN rfi_inspection_details i
		        ON r.id = i.rfi_id_fk
		    WHERE r.status = 'INSPECTION_DONE'
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countClosedInspectionsByDyHOd(
		        @Param("userId") String userId);
	
	


	// For Engineer
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status = :status
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusAndDyHodUserId(
		        @Param("status") String status,
		        @Param("userId") String userId);
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status IN (:statuses)
		      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countByStatusesAndAssignedPersonUserId(
		        @Param("statuses") List<String> statuses,
		        @Param("userId") String userId);
	
	
	
	
	@Query(value = """
		    SELECT COUNT(r.id)
		    FROM rfi_data r
		    WHERE r.status IN (:statuses)
		      AND r.dy_hod_user_id = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND i.test_insite_lab = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.user_id_of_representative = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND (i.test_insite_lab = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.user_id_of_representative = :userId
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByRegularUser(
		        @Param("userId") String userId);

	@Query("""
		    SELECT COUNT(DISTINCT r)
		    FROM RFI r
		    JOIN r.inspectionDetails i
		    WHERE r.status = com.swr.swrbackend.rfi.constants.EnumRfiStatus.INSPECTION_DONE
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
		      AND i.test_insite_lab = 'Accepted'
		      AND (rv.action = 'approved' OR rv.action IS NULL)
		      AND r.contract_id IN (:contracts)
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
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
		      AND (i.test_insite_lab = 'rejected'
		           OR rv.action = 'rejected')
		      AND r.contract_id IN (:contracts)
		      AND (r.is_deleted = 0 OR r.is_deleted IS NULL)
		    """, nativeQuery = true)
		long countRejectedInspectionsByContracts(
		        @Param("contracts") List<String> contracts);
	
	
	
	@Query("""
		    SELECT COUNT(DISTINCT r)
		    FROM RFI r
		    JOIN r.inspectionDetails i
		    WHERE r.status = com.swr.swrbackend.rfi.constants.EnumRfiStatus.INSPECTION_DONE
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

	@Query(value = """
			    SELECT
			        r.id AS id,
			        ANY_VALUE(r.rfi_id) AS rfiId,
			        ANY_VALUE(DATE_FORMAT(r.date_of_submission, '%Y-%m-%d')) AS dateOfSubmission,
			        ANY_VALUE(r.structure) AS structure,
			        ANY_VALUE(r.rfi_description) AS rfiDescription,
			        ANY_VALUE(r.created_by) AS rfiRequestedBy,
			        ANY_VALUE(r.client_department) AS department,
			        ANY_VALUE(r.assigned_person_client) AS person,
			        ANY_VALUE(DATE_FORMAT(r.date_of_inspection, '%Y-%m-%d')) AS dateRaised,
			        ANY_VALUE(DATE_FORMAT(i.inspection_date, '%Y-%m-%d')) AS dateResponded,
			        ANY_VALUE(i.test_insite_lab) AS enggApproval,
			        ANY_VALUE(r.status) AS status,
			        ANY_VALUE(r.e_sign_status) AS eStatus,
			        ANY_VALUE(COALESCE(r.reason_for_delete, i.ae_remarks, rv.remarks)) AS notes,
					ANY_VALUE(rv.action) AS validationStatus,
			        ANY_VALUE(r.project_name) AS project,
			        ANY_VALUE(r.work_short_name) AS work,
			        ANY_VALUE(r.contract_short_name) AS contract,
			        ANY_VALUE(r.name_of_representative) AS nameOfRepresentative,
			        ANY_VALUE(r.txn_id) AS txnId
			    FROM rfi_data AS r
			    LEFT JOIN rfi_inspection_details AS i
			        ON r.id = i.rfi_id_fk AND i.uploaded_by = 'Engg'
				LEFT JOIN (
				    SELECT v1.*
				    FROM rfi_validation v1
				    INNER JOIN (
				        SELECT rfi_id_fk, MAX(validated_on) AS max_validated_on
				        FROM rfi_validation
				        GROUP BY rfi_id_fk
				    ) v2 
				    ON v1.rfi_id_fk = v2.rfi_id_fk 
				    AND v1.validated_on = v2.max_validated_on
				) rv ON rv.rfi_id_fk = r.id
			    WHERE
			        (:#{#obj.project} IS NULL OR :#{#obj.project} = '' OR r.project_name = :#{#obj.project})
			        AND (:#{#obj.work} IS NULL OR :#{#obj.work} = '' OR r.work_short_name = :#{#obj.work})
			        AND (:#{#obj.contract} IS NULL OR :#{#obj.contract} = '' OR r.contract_short_name = :#{#obj.contract})
			    GROUP BY r.id
			    ORDER BY r.created_at DESC
			""", nativeQuery = true)
	List<RfiLogDTO> listAllRfiLogByDataAdmin(@Param("obj") RfiLogFetchDTO obj);
	
	
	// Filter queries for RFI Log page
	
	
	// ============================================================
	// RFI CATEGORY FILTER
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT
	        r.rfi_category::text AS rfiCategory

	    FROM rfi_data r

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND r.rfi_category IS NOT NULL

	      AND (
	            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
	            OR r.project_id = NULLIF(CAST(:projectId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
	            OR r.contract_id = NULLIF(CAST(:contractId AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY r.rfi_category::text
	    """, nativeQuery = true)
	List<RfiCategoryFilterDto> getRfiLogCategories(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("projectId") String projectId,
	        @Param("contractId") String contractId);


	// ============================================================
	// PROJECT FILTER
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT
	        p.project_id AS projectId,
	        p.project_name AS projectName

	    FROM rfi_data r

	    INNER JOIN project p
	        ON r.project_id = p.project_id

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND p.project_name IS NOT NULL
	      AND p.project_name <> ''

	      AND (
	            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
	            OR r.contract_id =
	                NULLIF(CAST(:contractId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
	            OR r.rfi_category::text =
	                NULLIF(CAST(:rfiCategory AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY p.project_name
	    """, nativeQuery = true)
	List<ProjectFilterDto> getRfiLogProjects(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("contractId") String contractId,
	        @Param("rfiCategory") String rfiCategory);


	// ============================================================
	// CONTRACT FILTER
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT
	        c.contract_id AS contractId,
	        c.contract_name AS contractName

	    FROM rfi_data r

	    INNER JOIN contract c
	        ON r.contract_id = c.contract_id

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND c.contract_name IS NOT NULL
	      AND c.contract_name <> ''

	      AND (
	            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
	            OR r.project_id =
	                NULLIF(CAST(:projectId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
	            OR r.rfi_category::text =
	                NULLIF(CAST(:rfiCategory AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY c.contract_name
	    """, nativeQuery = true)
	List<ContractFilterDto> getRfiLogContracts(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("projectId") String projectId,
	        @Param("rfiCategory") String rfiCategory);


	// ============================================================
	// STRUCTURE TYPE FILTER
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT
	        st.structure_type AS structureType

	    FROM rfi_data r

	    INNER JOIN structure_type st
	        ON r.structure_type = st.structure_type

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND r.structure_type IS NOT NULL
	      AND r.structure_type <> ''

	      AND (
	            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
	            OR r.project_id =
	                NULLIF(CAST(:projectId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
	            OR r.contract_id =
	                NULLIF(CAST(:contractId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:structureId AS TEXT), '') IS NULL
	            OR r.structure_id =
	                NULLIF(CAST(:structureId AS TEXT), '')::INTEGER
	          )

	      AND (
	            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
	            OR r.rfi_category::text =
	                NULLIF(CAST(:rfiCategory AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY st.structure_type
	    """, nativeQuery = true)
	List<StructureTypeFilterDto> getRfiLogStructureTypes(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("projectId") String projectId,
	        @Param("contractId") String contractId,
	        @Param("structureId") Integer structureId,
	        @Param("rfiCategory") String rfiCategory);


	// ============================================================
	// STRUCTURE FILTER
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT
	        s.structure_id AS structureId,
	        s.structure AS structure

	    FROM rfi_data r

	    INNER JOIN structure s
	        ON r.structure_id = s.structure_id

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND s.structure IS NOT NULL
	      AND s.structure <> ''

	      AND (
	            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
	            OR r.project_id =
	                NULLIF(CAST(:projectId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
	            OR r.contract_id =
	                NULLIF(CAST(:contractId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:structureType AS TEXT), '') IS NULL
	            OR r.structure_type =
	                NULLIF(CAST(:structureType AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
	            OR r.rfi_category::text =
	                NULLIF(CAST(:rfiCategory AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY s.structure
	    """, nativeQuery = true)
	List<StructureFilterDto> getRfiLogStructures(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("projectId") String projectId,
	        @Param("contractId") String contractId,
	        @Param("structureType") String structureType,
	        @Param("rfiCategory") String rfiCategory);


	// ============================================================
	// MATERIAL FILTER
	// ============================================================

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

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND r.material IS NOT NULL
	      AND r.material <> ''

	      AND (
	            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
	            OR r.project_id =
	                NULLIF(CAST(:projectId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
	            OR r.contract_id =
	                NULLIF(CAST(:contractId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:itemId AS TEXT), '') IS NULL
	            OR r.item =
	                NULLIF(CAST(:itemId AS TEXT), '')::SMALLINT
	          )

	      AND (
	            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
	            OR r.rfi_category::text =
	                NULLIF(CAST(:rfiCategory AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY isc.sub_category
	    """, nativeQuery = true)
	List<MaterialFilterDto> getRfiLogMaterials(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("projectId") String projectId,
	        @Param("contractId") String contractId,
	        @Param("itemId") Integer itemId,
	        @Param("rfiCategory") String rfiCategory);


	// ============================================================
	// ITEM FILTER
	// ============================================================

	@Query(value = """
	    SELECT DISTINCT
	        it.item_id AS itemId,
	        it.item_name AS itemName

	    FROM rfi_data r

	    INNER JOIN inspection_items it
	        ON r.item = it.item_id

	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)

	      AND r.item IS NOT NULL

	      AND (
	            NULLIF(CAST(:projectId AS TEXT), '') IS NULL
	            OR r.project_id =
	                NULLIF(CAST(:projectId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:contractId AS TEXT), '') IS NULL
	            OR r.contract_id =
	                NULLIF(CAST(:contractId AS TEXT), '')
	          )

	      AND (
	            NULLIF(CAST(:materialId AS TEXT), '') IS NULL
	            OR NULLIF(CAST(:materialId AS TEXT), '') =
	                ANY(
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
	            NULLIF(CAST(:rfiCategory AS TEXT), '') IS NULL
	            OR r.rfi_category::text =
	                NULLIF(CAST(:rfiCategory AS TEXT), '')
	          )

	      AND (
	            :accessType = 'ADMIN'

	            OR (
	                :accessType = 'DYHOD'
	                AND r.dy_hod_user_id = :userId
	            )

	            OR (
	                :accessType = 'CONTRACTOR'
	                AND r.contract_id IN (:contracts)
	            )

	            OR (
	                :accessType = 'ENGINEER'
	                AND r.assigned_person_userid LIKE
	                    CONCAT('%', :userId, '%')
	            )

	            OR (
	                :accessType = 'REPRESENTATIVE'
	                AND LOWER(r.user_id_of_representative)
	                    = LOWER(:userId)
	            )

	            OR (
	                :accessType = 'CREATED_BY'
	                AND r.created_by_user_id = :userId
	            )
	          )

	    ORDER BY it.item_name
	    """, nativeQuery = true)
	List<ItemFilterDto> getRfiLogItems(
	        @Param("accessType") String accessType,
	        @Param("userId") String userId,
	        @Param("contracts") List<String> contracts,
	        @Param("projectId") String projectId,
	        @Param("contractId") String contractId,
	        @Param("materialId") String materialId,
	        @Param("rfiCategory") String rfiCategory);
	
	
	
	
			// ============================================================
			//  VALIDATION FILTERS
			//============================================================
			
			
			//===================== ADMIN PROJECT =====================
			
			@Query(value = """
			SELECT DISTINCT
			p.project_id AS projectId,
			p.project_name AS projectName
			
			FROM rfi_data r
			
			INNER JOIN project p
			ON r.project_id = p.project_id
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			
			AND (
			:contractId IS NULL
			OR :contractId = ''
			OR r.contract_id = :contractId
			)
			
			AND (
			:rfiCategory IS NULL
			OR :rfiCategory = ''
			OR r.rfi_category::text = :rfiCategory
			)
			
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getValidationProjectsItAdmin(
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory);
			
			
			//===================== ADMIN CONTRACT =====================
			
			@Query(value = """
			SELECT DISTINCT
			c.contract_id AS contractId,
			c.contract_name AS contractName
			
			FROM rfi_data r
			
			INNER JOIN contract c
			ON r.contract_id = c.contract_id
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			
			AND (
			:projectId IS NULL
			OR :projectId = ''
			OR r.project_id = :projectId
			)
			
			AND (
			:rfiCategory IS NULL
			OR :rfiCategory = ''
			OR r.rfi_category::text = :rfiCategory
			)
			
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getValidationContractsItAdmin(
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory);
			
			
			//===================== ADMIN RFI CATEGORY =====================
			
			@Query(value = """
			SELECT DISTINCT
			r.rfi_category::text AS rfiCategory
			
			FROM rfi_data r
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND r.rfi_category IS NOT NULL
			AND r.rfi_category::text <> ''
			
			AND (
			:projectId IS NULL
			OR :projectId = ''
			OR r.project_id = :projectId
			)
			
			AND (
			:contractId IS NULL
			OR :contractId = ''
			OR r.contract_id = :contractId
			)
			
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<RfiCategoryFilterDto> getValidationRfiCategoriesItAdmin(
			@Param("projectId") String projectId,
			@Param("contractId") String contractId);
			
			
			//============================================================
			//DY HOD
			//============================================================
			
			
			//===================== DY HOD PROJECT =====================
			
			@Query(value = """
			SELECT DISTINCT
			p.project_id AS projectId,
			p.project_name AS projectName
			
			FROM rfi_data r
			
			INNER JOIN project p
			ON r.project_id = p.project_id
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE r.dy_hod_user_id = :userId
			
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			
			AND (
			:contractId IS NULL
			OR :contractId = ''
			OR r.contract_id = :contractId
			)
			
			AND (
			:rfiCategory IS NULL
			OR :rfiCategory = ''
			OR r.rfi_category::text = :rfiCategory
			)
			
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getValidationProjectsDyHod(
			@Param("userId") String userId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory);
			
			
			//===================== DY HOD CONTRACT =====================
			
			@Query(value = """
			SELECT DISTINCT
			c.contract_id AS contractId,
			c.contract_name AS contractName
			
			FROM rfi_data r
			
			INNER JOIN contract c
			ON r.contract_id = c.contract_id
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE r.dy_hod_user_id = :userId
			
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			
			AND (
			:projectId IS NULL
			OR :projectId = ''
			OR r.project_id = :projectId
			)
			
			AND (
			:rfiCategory IS NULL
			OR :rfiCategory = ''
			OR r.rfi_category::text = :rfiCategory
			)
			
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getValidationContractsDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory);
			
			
			//===================== DY HOD RFI CATEGORY =====================
			
			@Query(value = """
			SELECT DISTINCT
			r.rfi_category::text AS rfiCategory
			
			FROM rfi_data r
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE r.dy_hod_user_id = :userId
			
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND r.rfi_category IS NOT NULL
			AND r.rfi_category::text <> ''
			
			AND (
			:projectId IS NULL
			OR :projectId = ''
			OR r.project_id = :projectId
			)
			
			AND (
			:contractId IS NULL
			OR :contractId = ''
			OR r.contract_id = :contractId
			)
			
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<RfiCategoryFilterDto> getValidationRfiCategoriesDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId);
			
			
			//============================================================
			//ENGINEER
			//============================================================
			
			
			//===================== ENGINEER PROJECT =====================
			
			@Query(value = """
			SELECT DISTINCT
			p.project_id AS projectId,
			p.project_name AS projectName
			
			FROM rfi_data r
			
			INNER JOIN project p
			ON r.project_id = p.project_id
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			
			AND (
			:contractId IS NULL
			OR :contractId = ''
			OR r.contract_id = :contractId
			)
			
			AND (
			:rfiCategory IS NULL
			OR :rfiCategory = ''
			OR r.rfi_category::text = :rfiCategory
			)
			
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getValidationProjectsAssignedBy(
			@Param("userId") String userId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory);
			
			
			//===================== ENGINEER CONTRACT =====================
			
			@Query(value = """
			SELECT DISTINCT
			c.contract_id AS contractId,
			c.contract_name AS contractName
			
			FROM rfi_data r
			
			INNER JOIN contract c
			ON r.contract_id = c.contract_id
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			
			AND (
			:projectId IS NULL
			OR :projectId = ''
			OR r.project_id = :projectId
			)
			
			AND (
			:rfiCategory IS NULL
			OR :rfiCategory = ''
			OR r.rfi_category::text = :rfiCategory
			)
			
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getValidationContractsAssignedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory);
			
			
			//===================== ENGINEER RFI CATEGORY =====================
			
			@Query(value = """
			SELECT DISTINCT
			r.rfi_category::text AS rfiCategory
			
			FROM rfi_data r
			
			INNER JOIN rfi_validation rv
			ON r.id = rv.rfi_id_fk
			
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND r.rfi_category IS NOT NULL
			AND r.rfi_category::text <> ''
			
			AND (
			:projectId IS NULL
			OR :projectId = ''
			OR r.project_id = :projectId
			)
			
			AND (
			:contractId IS NULL
			OR :contractId = ''
			OR r.contract_id = :contractId
			)
			
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<RfiCategoryFilterDto> getValidationRfiCategoriesAssignedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId);
			
			// Inspection page and Created RFI page filter quries 
			
			
			// ============================================================
			// ========================= ADMIN =============================
			// ============================================================
			
			// ------------------------- PROJECT ----------------------------
			
			@Query(value = """
			SELECT DISTINCT
			p.project_id AS projectId,
			p.project_name AS projectName
			FROM rfi_data r
			JOIN project p
			ON r.project_id = p.project_id
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getProjectsAdmin(
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			// ------------------------- CONTRACT ---------------------------
			
			@Query(value = """
			SELECT DISTINCT
			c.contract_id AS contractId,
			c.contract_name AS contractName
			FROM rfi_data r
			JOIN contract c
			ON r.contract_id = c.contract_id
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getContractsAdmin(
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			// ------------------------- STRUCTURE --------------------------
			
			@Query(value = """
			SELECT DISTINCT
			s.structure_id AS structureId,
			s.structure AS structure
			FROM rfi_data r
			JOIN structure s
			ON r.structure_id = s.structure_id
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			
			ORDER BY s.structure
			""", nativeQuery = true)
			List<StructureFilterDto> getStructuresAdmin(
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			// ---------------------- STRUCTURE TYPE ------------------------
			
			@Query(value = """
			SELECT DISTINCT
			r.structure_type AS structureType
			FROM rfi_data r
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND r.structure_type IS NOT NULL
			AND r.structure_type <> ''
			
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			
			ORDER BY r.structure_type
			""", nativeQuery = true)
			List<StructureTypeFilterDto> getStructureTypesAdmin(
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			// --------------------------- ITEM -----------------------------
			
			@Query(value = """
			SELECT DISTINCT
			it.item_id AS itemId,
			it.item_name AS itemName
			FROM rfi_data r
			JOIN inspection_items it
			ON r.item = it.item_id
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(
			            replace(r.material, ' ', ''),
			            ','
			        )
			    )
			  )
			
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			
			ORDER BY it.item_name
			""", nativeQuery = true)
			List<ItemFilterDto> getItemsAdmin(
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("materialId") String materialId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			// ------------------------- MATERIAL ---------------------------
			
			@Query(value = """
			SELECT DISTINCT
			isc.insp_sub_category_id AS materialId,
			isc.sub_category AS materialName
			FROM rfi_data r
			JOIN inspection_sub_category isc
			ON isc.insp_sub_category_id::text = ANY(
			    string_to_array(
			        replace(r.material, ' ', ''),
			        ','
			    )
			)
			
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND r.material IS NOT NULL
			AND r.material <> ''
			
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			
			ORDER BY isc.sub_category
			""", nativeQuery = true)
			List<MaterialFilterDto> getMaterialsAdmin(
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			// ----------------------- RFI CATEGORY -------------------------
			
			@Query(value = """
			SELECT DISTINCT
			r.rfi_category::text AS rfiCategory
			FROM rfi_data r
			WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (
			        r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED'
			    )
			  )
			
			AND r.rfi_category IS NOT NULL
			
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(
			            replace(r.material, ' ', ''),
			            ','
			        )
			    )
			  )
			
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<String> getRfiCategoriesAdmin(
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("materialId") String materialId,
			@Param("requestedFormName") String requestedFormName);
			
			
			
			
			
			// ============================================================
			// ========================= DYHOD =============================
			// ============================================================
			
			@Query(value = """
			SELECT DISTINCT p.project_id AS projectId,
			            p.project_name AS projectName
			FROM rfi_data r
			JOIN project p ON r.project_id = p.project_id
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getProjectsDyHod(
			@Param("userId") String userId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT c.contract_id AS contractId,
			            c.contract_name AS contractName
			FROM rfi_data r
			JOIN contract c ON r.contract_id = c.contract_id
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getContractsDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT s.structure_id AS structureId,
			            s.structure AS structure
			FROM rfi_data r
			JOIN structure s ON r.structure_id = s.structure_id
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY s.structure
			""", nativeQuery = true)
			List<StructureFilterDto> getStructuresDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.structure_type AS structureType
			FROM rfi_data r
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.structure_type IS NOT NULL
			AND r.structure_type <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY r.structure_type
			""", nativeQuery = true)
			List<StructureTypeFilterDto> getStructureTypesDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT it.item_id AS itemId,
			            it.item_name AS itemName
			FROM rfi_data r
			JOIN inspection_items it ON r.item = it.item_id
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY it.item_name
			""", nativeQuery = true)
			List<ItemFilterDto> getItemsDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("materialId") String materialId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT isc.insp_sub_category_id AS materialId,
			            isc.sub_category AS materialName
			FROM rfi_data r
			JOIN inspection_sub_category isc
			ON isc.insp_sub_category_id::text = ANY(
			  string_to_array(replace(r.material, ' ', ''), ',')
			)
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.material IS NOT NULL
			AND r.material <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY isc.sub_category
			""", nativeQuery = true)
			List<MaterialFilterDto> getMaterialsDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.rfi_category::text AS rfiCategory
			FROM rfi_data r
			WHERE r.dy_hod_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.rfi_category IS NOT NULL
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<String> getRfiCategoriesDyHod(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("materialId") String materialId,
			@Param("requestedFormName") String requestedFormName);
			
			
			
			// ============================================================
			// ======================== ENGINEER ============================
			// ============================================================
			
			@Query(value = """
			SELECT DISTINCT p.project_id AS projectId,
			            p.project_name AS projectName
			FROM rfi_data r
			JOIN project p ON r.project_id = p.project_id
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getProjectsEngineer(
			@Param("userId") String userId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT c.contract_id AS contractId,
			            c.contract_name AS contractName
			FROM rfi_data r
			JOIN contract c ON r.contract_id = c.contract_id
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getContractsEngineer(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT s.structure_id AS structureId,
			            s.structure AS structure
			FROM rfi_data r
			JOIN structure s ON r.structure_id = s.structure_id
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY s.structure
			""", nativeQuery = true)
			List<StructureFilterDto> getStructuresEngineer(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.structure_type AS structureType
			FROM rfi_data r
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.structure_type IS NOT NULL
			AND r.structure_type <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY r.structure_type
			""", nativeQuery = true)
			List<StructureTypeFilterDto> getStructureTypesEngineer(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT it.item_id AS itemId,
			            it.item_name AS itemName
			FROM rfi_data r
			JOIN inspection_items it ON r.item = it.item_id
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY it.item_name
			""", nativeQuery = true)
			List<ItemFilterDto> getItemsEngineer(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("materialId") String materialId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT isc.insp_sub_category_id AS materialId,
			            isc.sub_category AS materialName
			FROM rfi_data r
			JOIN inspection_sub_category isc
			ON isc.insp_sub_category_id::text = ANY(
			  string_to_array(replace(r.material, ' ', ''), ',')
			)
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.material IS NOT NULL
			AND r.material <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY isc.sub_category
			""", nativeQuery = true)
			List<MaterialFilterDto> getMaterialsEngineer(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.rfi_category::text AS rfiCategory
			FROM rfi_data r
			WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.rfi_category IS NOT NULL
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<String> getRfiCategoriesEngineer(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("materialId") String materialId,
			@Param("requestedFormName") String requestedFormName);
			
			
			
			// ============================================================
			// ======================= CONTRACTOR ===========================
			// ============================================================
			
			@Query(value = """
			SELECT DISTINCT p.project_id AS projectId,
			            p.project_name AS projectName
			FROM rfi_data r
			JOIN project p ON r.project_id = p.project_id
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getProjectsContractor(
			@Param("contracts") List<String> contracts,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT c.contract_id AS contractId,
			            c.contract_name AS contractName
			FROM rfi_data r
			JOIN contract c ON r.contract_id = c.contract_id
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getContractsContractor(
			@Param("contracts") List<String> contracts,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT s.structure_id AS structureId,
			            s.structure AS structure
			FROM rfi_data r
			JOIN structure s ON r.structure_id = s.structure_id
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY s.structure
			""", nativeQuery = true)
			List<StructureFilterDto> getStructuresContractor(
			@Param("contracts") List<String> contracts,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.structure_type AS structureType
			FROM rfi_data r
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.structure_type IS NOT NULL
			AND r.structure_type <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY r.structure_type
			""", nativeQuery = true)
			List<StructureTypeFilterDto> getStructureTypesContractor(
			@Param("contracts") List<String> contracts,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT it.item_id AS itemId,
			            it.item_name AS itemName
			FROM rfi_data r
			JOIN inspection_items it ON r.item = it.item_id
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY it.item_name
			""", nativeQuery = true)
			List<ItemFilterDto> getItemsContractor(
			@Param("contracts") List<String> contracts,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("materialId") String materialId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT isc.insp_sub_category_id AS materialId,
			            isc.sub_category AS materialName
			FROM rfi_data r
			JOIN inspection_sub_category isc
			ON isc.insp_sub_category_id::text = ANY(
			  string_to_array(replace(r.material, ' ', ''), ',')
			)
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.material IS NOT NULL
			AND r.material <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY isc.sub_category
			""", nativeQuery = true)
			List<MaterialFilterDto> getMaterialsContractor(
			@Param("contracts") List<String> contracts,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.rfi_category::text AS rfiCategory
			FROM rfi_data r
			WHERE r.contract_id IN (:contracts)
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.rfi_category IS NOT NULL
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<String> getRfiCategoriesContractor(
			@Param("contracts") List<String> contracts,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("materialId") String materialId,
			@Param("requestedFormName") String requestedFormName);
			
			
			
			
			// ============================================================
			// ======================== CREATED BY ==========================
			// ============================================================
			
			@Query(value = """
			SELECT DISTINCT p.project_id AS projectId,
			            p.project_name AS projectName
			FROM rfi_data r
			JOIN project p ON r.project_id = p.project_id
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getProjectsCreatedBy(
			@Param("userId") String userId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT c.contract_id AS contractId,
			            c.contract_name AS contractName
			FROM rfi_data r
			JOIN contract c ON r.contract_id = c.contract_id
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getContractsCreatedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT s.structure_id AS structureId,
			            s.structure AS structure
			FROM rfi_data r
			JOIN structure s ON r.structure_id = s.structure_id
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY s.structure
			""", nativeQuery = true)
			List<StructureFilterDto> getStructuresCreatedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.structure_type AS structureType
			FROM rfi_data r
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.structure_type IS NOT NULL
			AND r.structure_type <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY r.structure_type
			""", nativeQuery = true)
			List<StructureTypeFilterDto> getStructureTypesCreatedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT it.item_id AS itemId,
			            it.item_name AS itemName
			FROM rfi_data r
			JOIN inspection_items it ON r.item = it.item_id
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY it.item_name
			""", nativeQuery = true)
			List<ItemFilterDto> getItemsCreatedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("materialId") String materialId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT isc.insp_sub_category_id AS materialId,
			            isc.sub_category AS materialName
			FROM rfi_data r
			JOIN inspection_sub_category isc
			ON isc.insp_sub_category_id::text = ANY(
			  string_to_array(replace(r.material, ' ', ''), ',')
			)
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.material IS NOT NULL
			AND r.material <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY isc.sub_category
			""", nativeQuery = true)
			List<MaterialFilterDto> getMaterialsCreatedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.rfi_category::text AS rfiCategory
			FROM rfi_data r
			WHERE r.created_by_user_id = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.rfi_category IS NOT NULL
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<String> getRfiCategoriesCreatedBy(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("materialId") String materialId,
			@Param("requestedFormName") String requestedFormName);
			
			
			
			// ============================================================
			// ==================== REPRESENTATIVE =========================
			// ============================================================
			
			@Query(value = """
			SELECT DISTINCT p.project_id AS projectId,
			            p.project_name AS projectName
			FROM rfi_data r
			JOIN project p ON r.project_id = p.project_id
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND p.project_name IS NOT NULL
			AND p.project_name <> ''
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY p.project_name
			""", nativeQuery = true)
			List<ProjectFilterDto> getProjectsRepresentative(
			@Param("userId") String userId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT c.contract_id AS contractId,
			            c.contract_name AS contractName
			FROM rfi_data r
			JOIN contract c ON r.contract_id = c.contract_id
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND c.contract_name IS NOT NULL
			AND c.contract_name <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY c.contract_name
			""", nativeQuery = true)
			List<ContractFilterDto> getContractsRepresentative(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT s.structure_id AS structureId,
			            s.structure AS structure
			FROM rfi_data r
			JOIN structure s ON r.structure_id = s.structure_id
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY s.structure
			""", nativeQuery = true)
			List<StructureFilterDto> getStructuresRepresentative(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.structure_type AS structureType
			FROM rfi_data r
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.structure_type IS NOT NULL
			AND r.structure_type <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY r.structure_type
			""", nativeQuery = true)
			List<StructureTypeFilterDto> getStructureTypesRepresentative(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT it.item_id AS itemId,
			            it.item_name AS itemName
			FROM rfi_data r
			JOIN inspection_items it ON r.item = it.item_id
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY it.item_name
			""", nativeQuery = true)
			List<ItemFilterDto> getItemsRepresentative(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("materialId") String materialId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT isc.insp_sub_category_id AS materialId,
			            isc.sub_category AS materialName
			FROM rfi_data r
			JOIN inspection_sub_category isc
			ON isc.insp_sub_category_id::text = ANY(
			  string_to_array(replace(r.material, ' ', ''), ',')
			)
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.material IS NOT NULL
			AND r.material <> ''
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:rfiCategory AS TEXT) IS NULL
			    OR CAST(:rfiCategory AS TEXT) = ''
			    OR r.rfi_category::text = CAST(:rfiCategory AS TEXT)
			  )
			ORDER BY isc.sub_category
			""", nativeQuery = true)
			List<MaterialFilterDto> getMaterialsRepresentative(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("rfiCategory") String rfiCategory,
			@Param("requestedFormName") String requestedFormName);
			
			
			@Query(value = """
			SELECT DISTINCT r.rfi_category::text AS rfiCategory
			FROM rfi_data r
			WHERE r.user_id_of_representative = :userId
			AND (r.is_deleted = false OR r.is_deleted IS NULL)
			AND (
			    :requestedFormName <> 'Inspection'
			    OR (r.status != 'INSPECTION_DONE'
			        AND r.status != 'CANCELLED')
			  )
			AND r.rfi_category IS NOT NULL
			AND (
			    CAST(:projectId AS TEXT) IS NULL
			    OR CAST(:projectId AS TEXT) = ''
			    OR r.project_id = CAST(:projectId AS TEXT)
			  )
			AND (
			    CAST(:contractId AS TEXT) IS NULL
			    OR CAST(:contractId AS TEXT) = ''
			    OR r.contract_id = CAST(:contractId AS TEXT)
			  )
			AND (
			    CAST(:structureId AS INTEGER) IS NULL
			    OR r.structure_id = CAST(:structureId AS INTEGER)
			  )
			AND (
			    CAST(:structureType AS TEXT) IS NULL
			    OR CAST(:structureType AS TEXT) = ''
			    OR r.structure_type = CAST(:structureType AS TEXT)
			  )
			AND (
			    CAST(:itemId AS INTEGER) IS NULL
			    OR r.item = CAST(:itemId AS INTEGER)
			  )
			AND (
			    CAST(:materialId AS TEXT) IS NULL
			    OR CAST(:materialId AS TEXT) = ''
			    OR CAST(:materialId AS TEXT) = ANY(
			        string_to_array(replace(r.material, ' ', ''), ',')
			    )
			  )
			ORDER BY r.rfi_category::text
			""", nativeQuery = true)
			List<String> getRfiCategoriesRepresentative(
			@Param("userId") String userId,
			@Param("projectId") String projectId,
			@Param("contractId") String contractId,
			@Param("structureId") Integer structureId,
			@Param("structureType") String structureType,
			@Param("itemId") Integer itemId,
			@Param("materialId") String materialId,
			@Param("requestedFormName") String requestedFormName);
				
				
				
	

	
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
	
    @Query("SELECT r FROM RFI r WHERE (r.isDeleted IS NULL OR r.isDeleted = false) AND r.rfiCategory = :category")
    List<RFI> findAllActiveByCategory(@Param("category") RfiCategory category);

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
 
}