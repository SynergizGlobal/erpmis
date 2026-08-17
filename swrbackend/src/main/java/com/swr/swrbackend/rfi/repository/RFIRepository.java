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
import com.swr.swrbackend.rfi.dto.ContractInfoProjection;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.InspectionItemProjection;
import com.swr.swrbackend.rfi.dto.InspectionSubCategoryProjection;
import com.swr.swrbackend.rfi.dto.InspectionTypeProjection;
import com.swr.swrbackend.rfi.dto.RfiDetailsLogDTO;
import com.swr.swrbackend.rfi.dto.RfiListDTO;
import com.swr.swrbackend.rfi.dto.RfiLogDTO;
import com.swr.swrbackend.rfi.dto.RfiLogFetchDTO;
import com.swr.swrbackend.rfi.dto.RfiReportDTO;
import com.swr.swrbackend.rfi.dto.RfiStatusProjection;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RfiDescription;

import jakarta.transaction.Transactional;

@Repository
public interface RFIRepository extends JpaRepository<RFI, Long> {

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
					    r.contract_id AS contractId,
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
					    ic.site_image AS imgClient,
					    ico.site_image AS imgContractor,
					    ico.post_test_report_path AS testResCon,
					    ic.post_test_report_path AS testResEngg,
					    r.project_name AS projectName,
					    r.contract_short_name AS contractName
					FROM rfi_data r
					LEFT JOIN (
					    SELECT rfi_id_fk, site_image, test_insite_lab, post_test_report_path
					    FROM rfi_inspection_details
					    WHERE uploaded_by = 'Engg'
					) ic ON r.id = ic.rfi_id_fk
					LEFT JOIN (
					    SELECT rfi_id_fk, inspection_status, site_image, post_test_report_path, inspection_date, time_of_inspection
					    FROM rfi_inspection_details
					    WHERE uploaded_by != 'Engg'
					) ico ON r.id = ico.rfi_id_fk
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
					WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
					ORDER BY r.created_at DESC
			""", nativeQuery = true)
	List<RfiListDTO> findAllRfiList();

	@Query(value = "SELECT * FROM rfi_data WHERE id = :id", nativeQuery = true)
	Optional<RFI> findById(Long id);

	@Query("SELECT r FROM RFI r WHERE r.rfi_Id = :rfiId")
	Optional<RFI> findByRfiId(@Param("rfiId") String rfiId);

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
				    r.rfi_id,
				    r.id,
				    rv.id,
				    rv.action AS status,
				    rv.remarks AS remarks,
				    rv.validation_authority AS valdationAuth,
				    rv.comment,
				    r.project_name as projectName,
				    r.contract_short_name  as contractName
				FROM rfi_data r
				RIGHT JOIN rfi_validation rv
				    ON r.id = rv.rfi_id_fk
				WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
				ORDER BY rv.sent_for_validation_at DESC;
			""", nativeQuery = true)
	public List<GetRfiDTO> getRfiValidationsItAdmin();
	
	

	@Query(value = """
	        SELECT r.rfi_id,
	               r.id,
	               rv.id,
	               rv.action AS status,
	               rv.remarks AS remarks,
	               rv.validation_authority AS valdationAuth,
	               rv.comment,
				   r.project_name as projectName,
			   	   r.contract_short_name  as contractName
	        FROM rfi_data r
	        RIGHT JOIN rfi_validation rv
	            ON r.id = rv.rfi_id_fk
	        WHERE r.dy_hod_user_id = :userId
	          AND (r.is_deleted = false OR r.is_deleted IS NULL)
	        ORDER BY rv.sent_for_validation_at DESC
	        """, nativeQuery = true)
	List<GetRfiDTO> getRfiValidationsDyHod(@Param("userId") String userId);
	
	
	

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
				    r.rfi_id,
				    r.id,
				    rv.id,
				    rv.action AS status,
				    rv.remarks AS remarks,
				    rv.validation_authority AS valdationAuth,
				    rv.comment,
				    r.project_name as projectName,
			        r.contract_short_name  as contractName
				FROM rfi_data r
				RIGHT JOIN rfi_validation rv
				    ON r.id = rv.rfi_id_fk
				WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
				  AND r.is_deleted = false
				ORDER BY rv.sent_for_validation_at DESC;
			""", nativeQuery = true)
	public List<GetRfiDTO> getRfiValidationsAssignedBy(@Param("userId") String userId);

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
		        MAX(r.rfi_id) AS "rfiId",
		        MAX(r.structure) AS structure,
		        MAX(r.rfi_description) AS "rfiDescription",
		        MAX(r.created_by) AS "rfiRequestedBy",
		        MAX(r.client_department) AS department,
		        MAX(r.assigned_person_client) AS person,
		        MAX(TO_CHAR(r.created_at, 'DD-MM-YYYY')) AS "dateRaised",
		        MAX(TO_CHAR(ic.inspection_date, 'DD-MM-YYYY')) AS "conRespondedDate",
		        MAX(TO_CHAR(ie.inspection_date, 'DD-MM-YYYY')) AS "enggRespondedDate",
		        MAX(ie.test_insite_lab) AS "enggApproval",
		        MAX(r.status) AS status,
		        MAX(r.e_sign_status) AS "eStatus",
		        MAX(COALESCE(r.reason_for_delete, rv.remarks, ie.ae_remarks)) AS notes,
		        MAX(rv.action) AS "validationStatus",
		        MAX(r.project_name) AS project,
		        MAX(r.work_short_name) AS work,
		        MAX(r.contract_short_name) AS contract,
		        MAX(r.name_of_representative) AS "nameOfRepresentative",
		        MAX(r.txn_id) AS "txnId"

		    FROM rfi_data AS r

		    LEFT JOIN rfi_inspection_details AS ie
		        ON r.id = ie.rfi_id_fk AND ie.uploaded_by = 'Engg'
		    LEFT JOIN rfi_inspection_details AS ic
		        ON r.id = ic.rfi_id_fk AND ic.uploaded_by = 'CON'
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
		        (CAST(:#{#obj.project} AS varchar) IS NULL OR :#{#obj.project} = '' OR r.project_name = :#{#obj.project})
		        AND (CAST(:#{#obj.work} AS varchar) IS NULL OR :#{#obj.work} = '' OR r.work_short_name = :#{#obj.work})
		        AND (CAST(:#{#obj.contract} AS varchar) IS NULL OR :#{#obj.contract} = '' OR r.contract_short_name = :#{#obj.contract})
		    GROUP BY r.id
		    ORDER BY MAX(r.created_at) DESC
		    """, nativeQuery = true)
		List<RfiLogDTO> listAllRfiLogItAdmin(@Param("obj") RfiLogFetchDTO obj);

	// Default User Query by Created By
	@Query(value = """
							SELECT
			    r.id AS id,
			    MAX(r.rfi_id) AS "rfiId",
			    MAX(r.structure) AS structure,
			    MAX(r.rfi_description) AS "rfiDescription",
			    MAX(r.created_by) AS "rfiRequestedBy",
			    MAX(r.client_department) AS department,
			    MAX(r.assigned_person_client) AS person,
			    MAX(TO_CHAR(r.created_at, 'DD-MM-YYYY')) AS "dateRaised",
			    MAX(TO_CHAR(ic.inspection_date, 'DD-MM-YYYY')) AS "conRespondedDate",
			    MAX(TO_CHAR(ie.inspection_date, 'DD-MM-YYYY')) AS "enggRespondedDate",
			    MAX(ie.test_insite_lab) AS "enggApproval",
			    MAX(r.status) AS status,
			    MAX(r.e_sign_status) AS "eStatus",
			    MAX(COALESCE(r.reason_for_delete, rv.remarks, ie.ae_remarks)) AS notes,
			    MAX(rv.action) AS "validationStatus",
			    MAX(r.project_name) AS project,
			    MAX(r.work_short_name) AS work,
			    MAX(r.contract_short_name) AS contract,
			    MAX(r.name_of_representative) AS "nameOfRepresentative",
			    MAX(r.txn_id) AS "txnId"
			
			FROM rfi_data AS r
			
			LEFT JOIN rfi_inspection_details AS ie
			    ON r.id = ie.rfi_id_fk AND ie.uploaded_by = 'Engg'
			LEFT JOIN rfi_inspection_details AS ic
			    ON r.id = ic.rfi_id_fk AND ic.uploaded_by = 'CON'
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
			    r.created_by_user_id = :#{#obj.userId}
		        AND (CAST(:#{#obj.project} AS varchar) IS NULL OR :#{#obj.project} = '' OR r.project_name = :#{#obj.project})
		        AND (CAST(:#{#obj.work} AS varchar) IS NULL OR :#{#obj.work} = '' OR r.work_short_name = :#{#obj.work})
		        AND (CAST(:#{#obj.contract} AS varchar) IS NULL OR :#{#obj.contract} = '' OR r.contract_short_name = :#{#obj.contract})
			GROUP BY r.id
			ORDER BY MAX(r.created_at) DESC
			""", nativeQuery = true)
	List<RfiLogDTO> listAllRfiLogByCreatedBy(@Param("obj") RfiLogFetchDTO obj);

	@Query(value = """
		    SELECT
		        r.id AS id,
		        MAX(r.rfi_id) AS "rfiId",
		        MAX(r.structure) AS structure,
		        MAX(r.rfi_description) AS "rfiDescription",
		        MAX(r.created_by) AS "rfiRequestedBy",
		        MAX(r.client_department) AS department,
		        MAX(r.assigned_person_client) AS person,
		        MAX(TO_CHAR(r.date_of_inspection, 'YYYY-MM-DD')) AS "dateRaised",

		        MAX(TO_CHAR(ic.inspection_date, 'DD-MM-YYYY')) AS "conRespondedDate",
		        MAX(TO_CHAR(ie.inspection_date, 'DD-MM-YYYY')) AS "enggRespondedDate",

		        MAX(ie.test_insite_lab) AS "enggApproval",
		        MAX(r.status) AS status,
		        MAX(r.e_sign_status) AS "eStatus",
		        MAX(COALESCE(r.reason_for_delete, ie.ae_remarks, rv.remarks)) AS notes,
		        MAX(rv.action) AS "validationStatus",
		        MAX(r.project_name) AS project,
		        MAX(r.work_short_name) AS work,
		        MAX(r.contract_short_name) AS contract,
		        MAX(r.name_of_representative) AS "nameOfRepresentative",
		        MAX(r.txn_id) AS "txnId"

		    FROM rfi_data r

		    LEFT JOIN rfi_inspection_details ic
		        ON r.id = ic.rfi_id_fk
		        AND ic.uploaded_by != 'Engg'

		    LEFT JOIN rfi_inspection_details ie
		        ON r.id = ie.rfi_id_fk
		        AND ie.uploaded_by = 'Engg'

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
		    ) rv
		        ON rv.rfi_id_fk = r.id

		    WHERE
		        r.assigned_person_userid LIKE CONCAT('%', CAST(:#{#obj.userId} AS varchar), '%')

		        AND (CAST(:#{#obj.project} AS varchar) IS NULL
		             OR :#{#obj.project} = ''
		             OR r.project_name = :#{#obj.project})

		        AND (CAST(:#{#obj.work} AS varchar) IS NULL
		             OR :#{#obj.work} = ''
		             OR r.work_short_name = :#{#obj.work})

		        AND (CAST(:#{#obj.contract} AS varchar) IS NULL
		             OR :#{#obj.contract} = ''
		             OR r.contract_short_name = :#{#obj.contract})
		    GROUP BY r.id
		    ORDER BY MAX(r.created_at) DESC
		    """, nativeQuery = true)
		List<RfiLogDTO> listAllRfiLogByAssignedBy(@Param("obj") RfiLogFetchDTO obj);

	@Query(value = """
		    SELECT
		        r.id AS id,
		        MAX(r.rfi_id) AS "rfiId",
		        MAX(r.structure) AS structure,
		        MAX(r.rfi_description) AS "rfiDescription",
		        MAX(r.created_by) AS "rfiRequestedBy",
		        MAX(r.client_department) AS department,
		        MAX(r.assigned_person_client) AS person,
		        MAX(TO_CHAR(r.created_at, 'DD-MM-YYYY')) AS "dateRaised",
		        MAX(TO_CHAR(ic.inspection_date, 'DD-MM-YYYY')) AS "conRespondedDate",
		        MAX(TO_CHAR(ie.inspection_date, 'DD-MM-YYYY')) AS "enggRespondedDate",
		        MAX(ie.test_insite_lab) AS "enggApproval",
		        MAX(r.status) AS status,
		        MAX(r.e_sign_status) AS "eStatus",
		        MAX(COALESCE(r.reason_for_delete, rv.remarks, ie.ae_remarks)) AS notes,
		        MAX(rv.action) AS "validationStatus",
		        MAX(r.project_name) AS project,
		        MAX(r.work_short_name) AS work,
		        MAX(r.contract_short_name) AS contract,
		        MAX(r.name_of_representative) AS "nameOfRepresentative",
		        MAX(r.txn_id) AS "txnId"

		    FROM rfi_data AS r

		    LEFT JOIN rfi_inspection_details AS ie
		        ON r.id = ie.rfi_id_fk AND ie.uploaded_by = 'Engg'
		    LEFT JOIN rfi_inspection_details AS ic
		        ON r.id = ic.rfi_id_fk AND ic.uploaded_by = 'CON'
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
		        r.dy_hod_user_id = :#{#obj.userId}
		        AND (CAST(:#{#obj.project} AS varchar) IS NULL OR :#{#obj.project} = '' OR r.project_name = :#{#obj.project})
		        AND (CAST(:#{#obj.work} AS varchar) IS NULL OR :#{#obj.work} = '' OR r.work_short_name = :#{#obj.work})
		        AND (CAST(:#{#obj.contract} AS varchar) IS NULL OR :#{#obj.contract} = '' OR r.contract_short_name = :#{#obj.contract})
		    GROUP BY r.id
		    ORDER BY MAX(r.created_at) DESC
		    """, nativeQuery = true)
		List<RfiLogDTO> listAllRfiLogByDyHod(@Param("obj") RfiLogFetchDTO obj);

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
	
	
	
	@Query(value = """
		    SELECT
		        r.id AS id,
		        MAX(r.rfi_id) AS "rfiId",
		        MAX(r.structure) AS structure,
		        MAX(r.rfi_description) AS "rfiDescription",
		        MAX(r.created_by) AS "rfiRequestedBy",
		        MAX(r.client_department) AS department,
		        MAX(r.assigned_person_client) AS person,
		        MAX(TO_CHAR(r.date_of_inspection, 'YYYY-MM-DD')) AS "dateRaised",

		        MAX(TO_CHAR(ic.inspection_date, 'DD-MM-YYYY')) AS "conRespondedDate",
		        MAX(TO_CHAR(ie.inspection_date, 'DD-MM-YYYY')) AS "enggRespondedDate",

		        MAX(ie.test_insite_lab) AS "enggApproval",
		        MAX(r.status) AS status,
		        MAX(r.e_sign_status) AS "eStatus",
		        MAX(COALESCE(r.reason_for_delete, ie.ae_remarks, rv.remarks)) AS notes,
		        MAX(rv.action) AS "validationStatus",
		        MAX(r.project_name) AS project,
		        MAX(r.work_short_name) AS work,
		        MAX(r.contract_short_name) AS contract,
		        MAX(r.name_of_representative) AS "nameOfRepresentative",
		        MAX(r.txn_id) AS "txnId"

		    FROM rfi_data r

		    LEFT JOIN rfi_inspection_details ic
		        ON r.id = ic.rfi_id_fk
		        AND ic.uploaded_by != 'Engg'

		    LEFT JOIN rfi_inspection_details ie
		        ON r.id = ie.rfi_id_fk
		        AND ie.uploaded_by = 'Engg'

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
		    ) rv
		        ON rv.rfi_id_fk = r.id

		    WHERE
		        r.contract_id IN (:#{#obj.contracts})

		        AND (CAST(:#{#obj.project} AS varchar) IS NULL
		             OR :#{#obj.project} = ''
		             OR r.project_name = :#{#obj.project})

		        AND (CAST(:#{#obj.work} AS varchar) IS NULL
		             OR :#{#obj.work} = ''
		             OR r.work_short_name = :#{#obj.work})

		        AND (CAST(:#{#obj.contract} AS varchar) IS NULL
		             OR :#{#obj.contract} = ''
		             OR r.contract_short_name = :#{#obj.contract})
		    GROUP BY r.id
		    ORDER BY MAX(r.created_at) DESC
		    """, nativeQuery = true)
		List<RfiLogDTO> listAllRfiLogByContractor(@Param("obj") RfiLogFetchDTO obj);
	
	

	@Query(value = """
		    SELECT
		        r.id AS id,
		        MAX(r.rfi_id) AS "rfiId",
		        MAX(r.structure) AS structure,
		        MAX(r.rfi_description) AS "rfiDescription",
		        MAX(r.created_by) AS "rfiRequestedBy",
		        MAX(r.client_department) AS department,
		        MAX(r.assigned_person_client) AS person,
		        MAX(TO_CHAR(r.date_of_inspection, 'YYYY-MM-DD')) AS "dateRaised",

		        MAX(TO_CHAR(ic.inspection_date, 'DD-MM-YYYY')) AS "conRespondedDate",
		        MAX(TO_CHAR(ie.inspection_date, 'DD-MM-YYYY')) AS "enggRespondedDate",

		        MAX(ie.test_insite_lab) AS "enggApproval",
		        MAX(r.status) AS status,
		        MAX(r.e_sign_status) AS "eStatus",
		        MAX(COALESCE(r.reason_for_delete, ie.ae_remarks, rv.remarks)) AS notes,
		        MAX(rv.action) AS "validationStatus",
		        MAX(r.project_name) AS project,
		        MAX(r.work_short_name) AS work,
		        MAX(r.contract_short_name) AS contract,
		        MAX(r.name_of_representative) AS "nameOfRepresentative",
		        MAX(r.txn_id) AS "txnId"

		    FROM rfi_data r

		    LEFT JOIN rfi_inspection_details ic
		        ON r.id = ic.rfi_id_fk
		        AND ic.uploaded_by != 'Engg'

		    LEFT JOIN rfi_inspection_details ie
		        ON r.id = ie.rfi_id_fk
		        AND ie.uploaded_by = 'Engg'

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
		    ) rv
		        ON rv.rfi_id_fk = r.id

		    WHERE
		        LOWER(r.user_id_of_representative) = LOWER(CAST(:#{#obj.userId} AS varchar))

		        AND (CAST(:#{#obj.project} AS varchar) IS NULL
		             OR :#{#obj.project} = ''
		             OR r.project_name = :#{#obj.project})

		        AND (CAST(:#{#obj.work} AS varchar) IS NULL
		             OR :#{#obj.work} = ''
		             OR r.work_short_name = :#{#obj.work})

		        AND (CAST(:#{#obj.contract} AS varchar) IS NULL
		             OR :#{#obj.contract} = ''
		             OR r.contract_short_name = :#{#obj.contract})
		    GROUP BY r.id
		    ORDER BY MAX(r.created_at) DESC
		    """, nativeQuery = true)
		List<RfiLogDTO> listAllRfiLogByRepresentative(@Param("obj") RfiLogFetchDTO obj);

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

	@Query(value = """
	    SELECT DISTINCT project_name
	    FROM rfi_data
	    WHERE project_name IS NOT NULL
	      AND project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR contract_short_name = :contract)
	    ORDER BY project_name
	    """, nativeQuery = true)
	List<String> listAllProjectFilter(@Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT contract_short_name
	    FROM rfi_data
	    WHERE contract_short_name IS NOT NULL
	      AND contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR project_name = :project)
	    ORDER BY contract_short_name
	    """, nativeQuery = true)
	List<String> listAllContractFilter(@Param("project") String project);


	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	      AND r.dy_hod_user_id = :#{#obj.userId}
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> listProjectFilterRfiLogByDyHod(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	      AND r.dy_hod_user_id = :#{#obj.userId}
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> listContractFilterRfiLogByDyHod(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("project") String project);


	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	      AND r.contract_id IN (:#{#obj.contracts})
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> listProjectFilterRfiLogByContractor(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	      AND r.contract_id IN (:#{#obj.contracts})
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> listContractFilterRfiLogByContractor(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("project") String project);


	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	      AND r.assigned_person_userid LIKE CONCAT('%', :#{#obj.userId}, '%')
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> listProjectFilterRfiLogByAssignedBy(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	      AND r.assigned_person_userid LIKE CONCAT('%', :#{#obj.userId}, '%')
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> listContractFilterRfiLogByAssignedBy(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("project") String project);


	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	      AND LOWER(r.user_id_of_representative) = LOWER(:#{#obj.userId})
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> listProjectFilterRfiLogByRepresentative(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	      AND LOWER(r.user_id_of_representative) = LOWER(:#{#obj.userId})
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> listContractFilterRfiLogByRepresentative(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("project") String project);


	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	      AND r.created_by_user_id = :#{#obj.userId}
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> listProjectFilterRfiLogByCreatedBy(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	      AND r.created_by_user_id = :#{#obj.userId}
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> listContractFilterRfiLogByCreatedBy(
	        @Param("obj") RfiLogFetchDTO obj,
	        @Param("project") String project);
	
	
	// Validation Required Filter Queries DyHod and Assigned Engineers Queries..
	
	
	// ===================== ADMIN =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    INNER JOIN rfi_validation rv
	        ON r.id = rv.rfi_id_fk
	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getValidationProjectsItAdmin(
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    INNER JOIN rfi_validation rv
	        ON r.id = rv.rfi_id_fk
	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getValidationContractsItAdmin(
	        @Param("project") String project);


	// ===================== DY HOD =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    INNER JOIN rfi_validation rv
	        ON r.id = rv.rfi_id_fk
	    WHERE r.dy_hod_user_id = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getValidationProjectsDyHod(
	        @Param("userId") String userId,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    INNER JOIN rfi_validation rv
	        ON r.id = rv.rfi_id_fk
	    WHERE r.dy_hod_user_id = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getValidationContractsDyHod(
	        @Param("userId") String userId,
	        @Param("project") String project);


	// ===================== ENGINEER =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    INNER JOIN rfi_validation rv
	        ON r.id = rv.rfi_id_fk
	    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getValidationProjectsAssignedBy(
	        @Param("userId") String userId,
	        @Param("contract") String contract);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    INNER JOIN rfi_validation rv
	        ON r.id = rv.rfi_id_fk
	    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getValidationContractsAssignedBy(
	        @Param("userId") String userId,
	        @Param("project") String project);
	
	
	// Inspection page and Created RFI page filter quries 
	
	
	// ===================== ADMIN =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getProjectsAdmin(
	        @Param("contract") String contract,
	        @Param("requestedFormName") String requestedFormName);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getContractsAdmin(
	        @Param("project") String project,
	        @Param("requestedFormName") String requestedFormName);


	// ===================== DYHOD =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.dy_hod_user_id = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getProjectsDyHod(
	        @Param("userId") String userId,
	        @Param("contract") String contract,
	        @Param("requestedFormName") String requestedFormName);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.dy_hod_user_id = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getContractsDyHod(
	        @Param("userId") String userId,
	        @Param("project") String project,
	        @Param("requestedFormName") String requestedFormName);


	// ===================== CONTRACTOR =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.contract_id IN (:contracts)
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getProjectsContractor(
	        @Param("contracts") List<String> contracts,
	        @Param("contract") String contract,
	        @Param("requestedFormName") String requestedFormName);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.contract_id IN (:contracts)
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getContractsContractor(
	        @Param("contracts") List<String> contracts,
	        @Param("project") String project,
	        @Param("requestedFormName") String requestedFormName);


	// ===================== ENGINEER =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getProjectsEngineer(
	        @Param("userId") String userId,
	        @Param("contract") String contract,
	        @Param("requestedFormName") String requestedFormName);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.assigned_person_userid LIKE CONCAT('%', :userId, '%')
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getContractsEngineer(
	        @Param("userId") String userId,
	        @Param("project") String project,
	        @Param("requestedFormName") String requestedFormName);


	// ===================== REGULAR USER =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.user_id_of_representative = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getProjectsRepresentative(
	        @Param("userId") String userId,
	        @Param("contract") String contract,
	        @Param("requestedFormName") String requestedFormName);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.user_id_of_representative = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getContractsRepresentative(
	        @Param("userId") String userId,
	        @Param("project") String project,
	        @Param("requestedFormName") String requestedFormName);


	// ===================== CREATED BY =====================

	@Query(value = """
	    SELECT DISTINCT r.project_name
	    FROM rfi_data r
	    WHERE r.created_by_user_id = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.project_name IS NOT NULL
	      AND r.project_name <> ''
	      AND (:contract IS NULL OR :contract = '' OR r.contract_short_name = :contract)
	    ORDER BY r.project_name
	    """, nativeQuery = true)
	List<String> getProjectsCreatedBy(
	        @Param("userId") String userId,
	        @Param("contract") String contract,
	        @Param("requestedFormName") String requestedFormName);


	@Query(value = """
	    SELECT DISTINCT r.contract_short_name
	    FROM rfi_data r
	    WHERE r.created_by_user_id = :userId
	      AND (r.is_deleted = false OR r.is_deleted IS NULL)
	      AND (
	            :requestedFormName <> 'Inspection'
	            OR (r.status != 'INSPECTION_DONE' AND r.status != 'CANCELLED')
	          )
	      AND r.contract_short_name IS NOT NULL
	      AND r.contract_short_name <> ''
	      AND (:project IS NULL OR :project = '' OR r.project_name = :project)
	    ORDER BY r.contract_short_name
	    """, nativeQuery = true)
	List<String> getContractsCreatedBy(
	        @Param("userId") String userId,
	        @Param("project") String project,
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
            "AND structure = :structure AND component = :component",
            nativeQuery = true)
    List<String> findTaskCodeUptoComponent(
            @Param("contractId") String contractId,
            @Param("structureType") String structureType,
            @Param("structure") String structure,
            @Param("component") String component);

    @Query(value = "SELECT DISTINCT a.task_code FROM p6_activities a " +
            "LEFT JOIN structure s ON s.structure_id = a.structure_id_fk " +
            "WHERE a.contract_id_fk = :contractId AND structure_type_fk = :structureType " +
            "AND structure = :structure",
            nativeQuery = true)
    List<String> findTaskCodeUptoStructure(
            @Param("contractId") String contractId,
            @Param("structureType") String structureType,
            @Param("structure") String structure);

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
 
}