package com.er.erbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.er.erbackend.rfi.dto.ContractFilterDto;
import com.er.erbackend.rfi.dto.GetRfiDTO;
import com.er.erbackend.rfi.dto.ProjectFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryFilterDto;
import com.er.erbackend.rfi.dto.RfiCategoryPermissionDto;
import com.er.erbackend.rfi.dto.UserNameEmailProjection;
import com.er.erbackend.rfi.dto.ValidationDetailsProjection;
import com.er.erbackend.rfi.dto.ValidationFileProjection;
import com.er.erbackend.rfi.dto.ValidationSiteImageProjection;
import com.er.erbackend.rfi.entity.RfiValidation;

@Repository
public interface RfiValidationRepository extends JpaRepository<RfiValidation, Long> {
	
	
	
	@Query(
		    value = """
		        SELECT
		            user_name AS "userName",
		            email_id AS "emailId"
		        FROM "user"
		        WHERE user_id = :userId
		        """,
		    nativeQuery = true
		)
		UserNameEmailProjection getCreatorNameAndEmailId(
		    @Param("userId") String userId
		);
	
	
	
	@Query(value =
	        "SELECT DISTINCT " +
	        "    u.user_id, " +
	        "    u.user_name, " +
	        "    up.validate_type " +
	        "FROM user_permissions up " +
	        "JOIN \"user\" u ON u.user_id = up.user_id " +
	        "JOIN contract_executive ce " +
	        "    ON ce.executive_user_id_fk = up.user_id " +
	        "WHERE LOWER(up.permission_type) = :permissionType " +
	        "  AND up.can_validate = TRUE " +
	        "  AND ce.contract_id_fk = :contractId " +
	        "  AND up.validate_type IS NOT NULL " +
	        "  AND TRIM(up.validate_type) <> '' " +
	        "  AND NOT EXISTS ( " +
	        "      SELECT 1 " +
	        "      FROM rfi_validation rv " +
	        "      WHERE rv.rfi_id_fk = :rfiId " +
	        "        AND rv.is_validation_completed = TRUE " +
	        "        AND UPPER(TRIM(rv.validation_type)) = " +
	        "            UPPER(TRIM(up.validate_type)) " +
	        "  ) " +
	        "ORDER BY u.user_name",
	        nativeQuery = true)
	List<Object[]> getValidatorsList(
	        @Param("contractId") String contractId,
	        @Param("permissionType") String permissionType,
	        @Param("rfiId") Long rfiId
	);
	
	@Query(value =
	        "SELECT DISTINCT " +
	        "    u.user_id, " +
	        "    u.user_name, " +
	        "    up.validate_type " +
	        "FROM user_permissions up " +
	        "JOIN \"user\" u ON u.user_id = up.user_id " +
	        "JOIN contract_executive ce " +
	        "    ON ce.executive_user_id_fk = up.user_id " +
	        "WHERE LOWER(up.permission_type) = :permissionType " +
	        "  AND up.can_validate = TRUE " +
	        "  AND ce.contract_id_fk = :contractId " +
	        "  AND up.validate_type IS NOT NULL " +
	        "  AND TRIM(up.validate_type) <> '' " +
	        "  AND UPPER(TRIM(up.validate_type)) = ( " +
	        "      SELECT UPPER(TRIM(rv.validation_type)) " +
	        "      FROM rfi_validation rv " +
	        "      WHERE rv.rfi_id_fk = :rfiId " +
	        "        AND rv.action = 'Returned_For_Clarification' " +
	        "      ORDER BY rv.id DESC " +
	        "      LIMIT 1 " +
	        "  ) " +
	        "ORDER BY u.user_name",
	        nativeQuery = true)
	List<Object[]> getValidatorsForRectification(
	        @Param("contractId") String contractId,
	        @Param("permissionType") String permissionType,
	        @Param("rfiId") Long rfiId
	);
	
	
	
	@Query(value = """
		    SELECT
		        u.user_id,
		        u.user_name,
		        up.validate_type
		    FROM user_permissions up
		    JOIN contract_executive ce
		        ON ce.executive_user_id_fk = up.user_id
		    JOIN "user" u
		        ON u.user_id = up.user_id
		    WHERE LOWER(TRIM(up.permission_type)) = :permissionType
		      AND up.can_validate = TRUE
		      AND ce.contract_id_fk = :contractId
		      AND UPPER(TRIM(up.validate_type)) = 'DY_CE'
		    ORDER BY up.permission_id DESC
		    LIMIT 1
		    """, nativeQuery = true)
		List<Object[]> getDyCeValidatorForReopen(
		        @Param("contractId") String contractId,
		        @Param("permissionType") String permissionType
		);
		
	
	List<RfiValidation> findByRfi_IdAndIsValidationCompletedTrueOrderByValidatedOnAsc(Long rfiId);
	
	List<RfiValidation> findByRfi_IdOrderByValidatedOnAsc(Long rfiId);
	
	
	

	@Query(value = """
		    SELECT
		        rv.id,
		        rv.validation_type,

		        COALESCE(u.user_name, '') AS sender_name,

		        COALESCE(
		            NULLIF(TRIM(rv.validated_by_user_name), ''),
		            NULLIF(TRIM(rv.sent_to_user_name), ''),
		            ''
		        ) AS validator_name,

		        COALESCE(rv.action, 'Pending') AS status,

		        TO_CHAR(rv.sent_for_validation_at, 'DD-MM-YYYY HH24:MI:SS') AS sent_on,

		        TO_CHAR(rv.validated_on, 'DD-MM-YYYY HH24:MI:SS') AS validated_on,

		        rv.remarks,
		        rv.comment

		    FROM rfi_validation rv

		    LEFT JOIN "user" u
		        ON u.user_id = rv.sent_by_user_id

		    WHERE rv.rfi_id_fk = :rfiId

		    ORDER BY rv.sent_for_validation_at ASC

		    """, nativeQuery = true)
		List<Object[]> findCompletedValidationHistoryForInspection(
		        @Param("rfiId") Long rfiId
		);
		
		
		
		// FETCH VALIDATION HISTORY UP TO THE SELECTED VALIDATION ID
		@Query(value = """
			    SELECT
			        rv.id,
			        rv.validation_type,
			        COALESCE(u.user_name, '') AS sender_name,
			        COALESCE(
			            NULLIF(TRIM(rv.validated_by_user_name), ''),
			            NULLIF(TRIM(rv.sent_to_user_name), ''),
			            ''
			        ) AS validator_name,
			        COALESCE(rv.action, 'Pending') AS status,
			        TO_CHAR(rv.sent_for_validation_at, 'DD-MM-YYYY HH24:MI:SS') AS sent_on,
			        TO_CHAR(rv.validated_on, 'DD-MM-YYYY HH24:MI:SS') AS validated_on,
			        COALESCE(rv.remarks, 'Pending') AS remarks,
			        COALESCE(rv.comment, 'Pending') AS comment
			    FROM rfi_validation rv
			    LEFT JOIN "user" u
			        ON u.user_id = rv.sent_by_user_id
			    WHERE rv.rfi_id_fk = :rfiId
			      AND rv.id <= :validationId
			      AND rv.validation_type = (
			          SELECT target.validation_type
			          FROM rfi_validation target
			          WHERE target.id = :validationId
			            AND target.rfi_id_fk = :rfiId
			      )
			    ORDER BY rv.id ASC
			    """, nativeQuery = true)
			List<Object[]> findValidationHistoryForValidationPreview(
			        @Param("rfiId") Long rfiId,
			        @Param("validationId") Long validationId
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
			RfiCategoryPermissionDto findRFIValidationAccessPermissions(
			        @Param("userId") String userId);
		
		
		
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
		
		
		
		
		// Updated query-method snippets from the supplied repository file.
		// Add these methods/annotations to your existing repository interface; package/import/class
		// declarations were not present in the supplied snippet and are intentionally not invented.

		// IT Admins Query

				@Query(value = """

					    SELECT

					        r.rfi_category AS rfiCatgory,

					        r.rfi_id,

					        r.id,

					        rv.id,

					        rv.action AS status,

					        rv.remarks AS remarks,

					        r.status AS rfiStatus,
					        
					        (
							    COALESCE(r.is_reopened, FALSE)
							    AND r.status NOT IN (
							        'INSPECTION_DONE',
							        'CANCELLED',
							        'DELETED'
							    )
							) AS "isRfiReOpened",

					        rv.comment,

					        r.project_name AS projectName,

					        r.contract_short_name AS contractName

					    FROM rfi_data r

					    RIGHT JOIN rfi_validation rv

					        ON r.id = rv.rfi_id_fk

					    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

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
			        @Param("rfiId") Long rfiId,
			        @Param("projectId") String projectId,

					        @Param("contractId") String contractId,

					        @Param("rfiCategory") String rfiCategory);

			// HOD or Data-Admins query	

				@Query(value = """

					    SELECT

					        r.rfi_category AS rfiCatgory,

					        r.rfi_id AS rfi_id,

					        r.id AS id,

					        rv.id AS validationId,

					        rv.action AS status,

					        rv.remarks AS remarks,
					        
					        
					        (
							    COALESCE(r.is_reopened, FALSE)
							    AND r.status NOT IN (
							        'INSPECTION_DONE',
							        'CANCELLED',
							        'DELETED'
							    )
							) AS "isRfiReOpened",

					        r.status AS rfiStatus,

					        rv.comment AS comment,

					        r.project_name AS projectName,

					        r.contract_short_name AS contractName

					    FROM rfi_data r

					    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

					    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

					      AND r.contract_id IN (:contracts)

					      AND (:projectId IS NULL OR r.project_id = :projectId)

					      AND (:contractId IS NULL OR r.contract_id = :contractId)

					      AND (:rfiCategory IS NULL

					           OR r.rfi_category::text = :rfiCategory)

					    ORDER BY rv.sent_for_validation_at DESC

					    """, nativeQuery = true)

					List<GetRfiDTO> getRfiValidationsByContracts(
			        @Param("rfiId") Long rfiId,
			        @Param("contracts") List<String> contracts,

					        @Param("projectId") String projectId,

					        @Param("contractId") String contractId,

					        @Param("rfiCategory") String rfiCategory);

				// Validators query

				@Query(value = """

					    SELECT

					        r.rfi_category AS rfiCatgory,

					        r.rfi_id AS rfi_id,

					        r.id AS id,

					        rv.id AS validationId,

					        rv.action AS status,

					        rv.remarks AS remarks,

					        r.status AS rfiStatus,
					        
					        (
							    COALESCE(r.is_reopened, FALSE)
							    AND r.status NOT IN (
							        'INSPECTION_DONE',
							        'CANCELLED',
							        'DELETED'
							    )
							) AS "isRfiReOpened",

					        rv.comment AS comment,

					        r.project_name AS projectName,

					        r.contract_short_name AS contractName

					    FROM rfi_data r

					    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

					    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

					      AND rv.sent_to_user_id = :userId

					      AND EXISTS (

					          SELECT 1

					          FROM user_permissions up

					          WHERE up.user_id = :userId

					            AND UPPER(up.module_name) = 'RFI'

					            AND UPPER(up.permission_type) =

					                UPPER(r.rfi_category::text)

					            AND up.can_validate = true

					      )

					      AND (:projectId IS NULL OR r.project_id = :projectId)

					      AND (:contractId IS NULL OR r.contract_id = :contractId)

					      AND (:rfiCategory IS NULL

					           OR r.rfi_category::text = :rfiCategory)

					    ORDER BY rv.sent_for_validation_at DESC

					    """, nativeQuery = true)

					List<GetRfiDTO> getRfiValidationsSentToUser(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

					        @Param("projectId") String projectId,

					        @Param("contractId") String contractId,

					        @Param("rfiCategory") String rfiCategory);

				// Engineer 

				@Query(value = """

					    SELECT

					        r.rfi_category AS rfiCatgory,

					        r.rfi_id AS rfi_id,

					        r.id AS id,

					        rv.id AS validationId,

					        rv.action AS status,

					        rv.remarks AS remarks,

					        r.status AS rfiStatus,
					        
					        (
							    COALESCE(r.is_reopened, FALSE)
							    AND r.status NOT IN (
							        'INSPECTION_DONE',
							        'CANCELLED',
							        'DELETED'
							    )
							) AS "isRfiReOpened",

					        rv.comment AS comment,

					        r.project_name AS projectName,

					        r.contract_short_name AS contractName

					    FROM rfi_data r

					    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

					    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

					      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')

					      AND EXISTS (

					          SELECT 1

					          FROM user_permissions up

					          WHERE up.user_id = :userId

					            AND UPPER(up.module_name) = 'RFI'

					            AND UPPER(up.permission_type) =

					                UPPER(r.rfi_category::text)

					            AND up.can_verify = true

					      )

					      AND (:projectId IS NULL OR r.project_id = :projectId)

					      AND (:contractId IS NULL OR r.contract_id = :contractId)

					      AND (:rfiCategory IS NULL

					           OR r.rfi_category::text = :rfiCategory)

					    ORDER BY rv.sent_for_validation_at DESC

					    """, nativeQuery = true)

					List<GetRfiDTO> getRfiValidationsAssignedToEngineer(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

					        @Param("projectId") String projectId,

					        @Param("contractId") String contractId,

					        @Param("rfiCategory") String rfiCategory);

		// Validation Page Filter queries (RfiCategory, Project & Contracts)		

				// ============================================================

				// PROJECT FILTERS

				// ============================================================

				// 1. IT ADMIN

				@Query(value = """

				    SELECT DISTINCT

				        p.project_id AS projectId,

				        p.project_name AS projectName

				    FROM rfi_data r

				    JOIN project p ON r.project_id = p.project_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND p.project_name IS NOT NULL

				      AND p.project_name <> ''

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY p.project_name

				    """, nativeQuery = true)

				List<ProjectFilterDto> getValidationProjectsItAdmin(
			        @Param("rfiId") Long rfiId,
			        @Param("contractId") String contractId,

				        @Param("rfiCategory") String rfiCategory);

				// 2. DATA ADMIN / HOD: assigned contracts

				@Query(value = """

				    SELECT DISTINCT

				        p.project_id AS projectId,

				        p.project_name AS projectName

				    FROM rfi_data r

				    JOIN project p ON r.project_id = p.project_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.contract_id IN (:contracts)

				      AND p.project_name IS NOT NULL

				      AND p.project_name <> ''

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY p.project_name

				    """, nativeQuery = true)

				List<ProjectFilterDto> getValidationProjectsByAssignedContracts(
			        @Param("rfiId") Long rfiId,
			        @Param("contracts") List<String> contracts,

				        @Param("contractId") String contractId,

				        @Param("rfiCategory") String rfiCategory);

				// 3. VALIDATOR: validations sent to user

				@Query(value = """

				    SELECT DISTINCT

				        p.project_id AS projectId,

				        p.project_name AS projectName

				    FROM rfi_data r

				    JOIN project p ON r.project_id = p.project_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND rv.sent_to_user_id = :userId

				      AND EXISTS (

				          SELECT 1

				          FROM user_permissions up

				          WHERE up.user_id = :userId

				            AND UPPER(up.module_name) = 'RFI'

				            AND UPPER(up.permission_type) =

				                UPPER(r.rfi_category::text)

				            AND up.can_validate = true

				      )

				      AND p.project_name IS NOT NULL

				      AND p.project_name <> ''

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY p.project_name

				    """, nativeQuery = true)

				List<ProjectFilterDto> getValidationProjectsSentToUser(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

				        @Param("contractId") String contractId,

				        @Param("rfiCategory") String rfiCategory);

				// 4. ENGINEER: assigned RFIs with can_verify

				@Query(value = """

				    SELECT DISTINCT

				        p.project_id AS projectId,

				        p.project_name AS projectName

				    FROM rfi_data r

				    JOIN project p ON r.project_id = p.project_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')

				      AND EXISTS (

				          SELECT 1

				          FROM user_permissions up

				          WHERE up.user_id = :userId

				            AND UPPER(up.module_name) = 'RFI'

				            AND UPPER(up.permission_type) =

				                UPPER(r.rfi_category::text)

				            AND up.can_verify = true

				      )

				      AND p.project_name IS NOT NULL

				      AND p.project_name <> ''

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY p.project_name

				    """, nativeQuery = true)

				List<ProjectFilterDto> getValidationProjectsAssignedToEngineer(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

				        @Param("contractId") String contractId,

				        @Param("rfiCategory") String rfiCategory);

				// ============================================================

				// CONTRACT FILTERS

				// ============================================================

				// 1. IT ADMIN

				@Query(value = """

				    SELECT DISTINCT

				        c.contract_id AS contractId,

				        c.contract_short_name AS contractName

				    FROM rfi_data r

				    JOIN contract c ON r.contract_id = c.contract_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND c.contract_short_name IS NOT NULL

				      AND c.contract_short_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_short_name

				    """, nativeQuery = true)

				List<ContractFilterDto> getValidationContractsItAdmin(
			        @Param("rfiId") Long rfiId,
			        @Param("projectId") String projectId,

				        @Param("rfiCategory") String rfiCategory);

				// 2. DATA ADMIN / HOD

				@Query(value = """

				    SELECT DISTINCT

				        c.contract_id AS contractId,

				        c.contract_short_name AS contractName

				    FROM rfi_data r

				    JOIN contract c ON r.contract_id = c.contract_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.contract_id IN (:contracts)

				      AND c.contract_short_name IS NOT NULL

				      AND c.contract_short_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_short_name

				    """, nativeQuery = true)

				List<ContractFilterDto> getValidationContractsByAssignedContracts(
			        @Param("rfiId") Long rfiId,
			        @Param("contracts") List<String> contracts,

				        @Param("projectId") String projectId,

				        @Param("rfiCategory") String rfiCategory);

				// 3. VALIDATOR

				@Query(value = """

				    SELECT DISTINCT

				        c.contract_id AS contractId,

				        c.contract_short_name AS contractName

				    FROM rfi_data r

				    JOIN contract c ON r.contract_id = c.contract_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND rv.sent_to_user_id = :userId

				      AND EXISTS (

				          SELECT 1

				          FROM user_permissions up

				          WHERE up.user_id = :userId

				            AND UPPER(up.module_name) = 'RFI'

				            AND UPPER(up.permission_type) =

				                UPPER(r.rfi_category::text)

				            AND up.can_validate = true

				      )

				      AND c.contract_short_name IS NOT NULL

				      AND c.contract_short_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_short_name

				    """, nativeQuery = true)

				List<ContractFilterDto> getValidationContractsSentToUser(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

				        @Param("projectId") String projectId,

				        @Param("rfiCategory") String rfiCategory);

				// 4. ENGINEER

				@Query(value = """

				    SELECT DISTINCT

				        c.contract_id AS contractId,

				        c.contract_short_name AS contractName

				    FROM rfi_data r

				    JOIN contract c ON r.contract_id = c.contract_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')

				      AND EXISTS (

				          SELECT 1

				          FROM user_permissions up

				          WHERE up.user_id = :userId

				            AND UPPER(up.module_name) = 'RFI'

				            AND UPPER(up.permission_type) =

				                UPPER(r.rfi_category::text)

				            AND up.can_verify = true

				      )

				      AND c.contract_short_name IS NOT NULL

				      AND c.contract_short_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_short_name

				    """, nativeQuery = true)

				List<ContractFilterDto> getValidationContractsAssignedToEngineer(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

				        @Param("projectId") String projectId,

				        @Param("rfiCategory") String rfiCategory);

				// ============================================================

				// RFI CATEGORY FILTERS

				// ============================================================

				// 1. IT ADMIN

				@Query(value = """

				    SELECT DISTINCT

				        r.rfi_category::text AS rfiCategory

				    FROM rfi_data r

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.rfi_category IS NOT NULL

				      AND r.rfi_category::text <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				    ORDER BY r.rfi_category::text

				    """, nativeQuery = true)

				List<RfiCategoryFilterDto> getValidationRfiCategoriesItAdmin(
			        @Param("rfiId") Long rfiId,
			        @Param("projectId") String projectId,

				        @Param("contractId") String contractId);

				// 2. DATA ADMIN / HOD

				@Query(value = """

				    SELECT DISTINCT

				        r.rfi_category::text AS rfiCategory

				    FROM rfi_data r

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.contract_id IN (:contracts)

				      AND r.rfi_category IS NOT NULL

				      AND r.rfi_category::text <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				    ORDER BY r.rfi_category::text

				    """, nativeQuery = true)

				List<RfiCategoryFilterDto> getValidationRfiCategoriesByAssignedContracts(
			        @Param("rfiId") Long rfiId,
			        @Param("contracts") List<String> contracts,

				        @Param("projectId") String projectId,

				        @Param("contractId") String contractId);

				// 3. VALIDATOR

				@Query(value = """

				    SELECT DISTINCT

				        r.rfi_category::text AS rfiCategory

				    FROM rfi_data r

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND rv.sent_to_user_id = :userId

				      AND EXISTS (

				          SELECT 1

				          FROM user_permissions up

				          WHERE up.user_id = :userId

				            AND UPPER(up.module_name) = 'RFI'

				            AND UPPER(up.permission_type) =

				                UPPER(r.rfi_category::text)

				            AND up.can_validate = true

				      )

				      AND r.rfi_category IS NOT NULL

				      AND r.rfi_category::text <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				    ORDER BY r.rfi_category::text

				    """, nativeQuery = true)

				List<RfiCategoryFilterDto> getValidationCategoriesSentToUser(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

				        @Param("projectId") String projectId,

				        @Param("contractId") String contractId);

				// 4. ENGINEER

				@Query(value = """

				    SELECT DISTINCT

				        r.rfi_category::text AS rfiCategory

				    FROM rfi_data r

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.assigned_person_userid LIKE CONCAT('%', :userId, '%')

				      AND EXISTS (

				          SELECT 1

				          FROM user_permissions up

				          WHERE up.user_id = :userId

				            AND UPPER(up.module_name) = 'RFI'

				            AND UPPER(up.permission_type) =

				                UPPER(r.rfi_category::text)

				            AND up.can_verify = true

				      )

				      AND r.rfi_category IS NOT NULL

				      AND r.rfi_category::text <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:contractId IS NULL OR r.contract_id = :contractId)

				    ORDER BY r.rfi_category::text

				    """, nativeQuery = true)

				List<RfiCategoryFilterDto> getValidationCategoriesAssignedToEngineer(
			        @Param("rfiId") Long rfiId,
			        @Param("userId") String userId,

				        @Param("projectId") String projectId,

				        @Param("contractId") String contractId);

		
				@Modifying
				@Query(value = """
				    UPDATE rfi_validation
				    SET is_validation_completed = FALSE
				    WHERE rfi_id_fk = :rfiId
				      AND UPPER(TRIM(validation_type)) = 'DY_CE'
				    """, nativeQuery = true)
				int resetDyCeValidationByRfiId(@Param("rfiId") Long rfiId);

				
				// File upload queries
				
				@Modifying
				@Query(value = """
				    INSERT INTO rfi_validation_site_images
				    (validation_id_fk, rfi_id_fk, image_file_name, original_file_name, uploaded_by)
				    SELECT :validationId, :rfiId, :imageFileName, :originalFileName, :uploadedBy
				    WHERE EXISTS (
				        SELECT 1
				        FROM rfi_validation v
				        WHERE v.id = :validationId
				          AND v.rfi_id_fk = :rfiId
				    )
				    """, nativeQuery = true)
				int insertValidationSiteImage(
				        @Param("validationId") Long validationId,
				        @Param("rfiId") Long rfiId,
				        @Param("imageFileName") String imageFileName,
				        @Param("originalFileName") String originalFileName,
				        @Param("uploadedBy") String uploadedBy
				);


				@Modifying
				@Query(value = """
				    INSERT INTO rfi_validation_file_uploads
				    (validation_id_fk, rfi_id_fk, file_name, original_file_name, description, uploaded_by)
				    SELECT :validationId, :rfiId, :fileName, :originalFileName, :description, :uploadedBy
				    WHERE EXISTS (
				        SELECT 1
				        FROM rfi_validation v
				        WHERE v.id = :validationId
				          AND v.rfi_id_fk = :rfiId
				    )
				    """, nativeQuery = true)
				int insertValidationFile(
				        @Param("validationId") Long validationId,
				        @Param("rfiId") Long rfiId,
				        @Param("fileName") String fileName,
				        @Param("originalFileName") String originalFileName,
				        @Param("description") String description,
				        @Param("uploadedBy") String uploadedBy
				);
				
				
				// Validation files delete queries 
				
				
				
				// Find site image filename
				@Query(value = """
				    SELECT image_file_name
				    FROM rfi_validation_site_images
				    WHERE id = :id
				    """, nativeQuery = true)
				String findValidationSiteImageName(@Param("id") Long id);


				// Delete site image record
				@Modifying
				@Query(value = """
				    DELETE FROM rfi_validation_site_images
				    WHERE id = :id
				    """, nativeQuery = true)
				int deleteValidationSiteImage(@Param("id") Long id);


				// Find validation file filename
				@Query(value = """
				    SELECT file_name
				    FROM rfi_validation_file_uploads
				    WHERE id = :id
				    """, nativeQuery = true)
				String findValidationFileName(@Param("id") Long id);


				// Delete validation file record
				@Modifying
				@Query(value = """
				    DELETE FROM rfi_validation_file_uploads
				    WHERE id = :id
				    """, nativeQuery = true)
				int deleteValidationFile(@Param("id") Long id);
				
				
				
				
				
// Get view details queries
				
				
				// ========================================================
				// FETCH VALIDATION DETAILS
				// ========================================================

				// ========================================================
				// FETCH VALIDATION DETAILS WITH RFI INFORMATION
				// ========================================================

				@Query(value = """
					    SELECT
					        v.id AS "validationId",
					        r.id AS "rfiId",
					        r.rfi_id AS "rfiNumber",
					        r.rfi_category::text AS "rfiCategory",
					        p.project_name AS "projectName",
					        c.contract_short_name AS "contractName",
					        (
					            COALESCE(r.is_reopened, FALSE)
					            AND COALESCE(r.status::text, '') NOT IN (
					                'INSPECTION_DONE',
					                'CANCELLED',
					                'DELETED',
					                'REJECTED'
					            )
					        ) AS "rfiReOpened",
					        r.reopen_reason AS "reopenReason"
					    FROM rfi_validation v
					    INNER JOIN rfi_data r
					        ON r.id = v.rfi_id_fk
					    LEFT JOIN project p
					        ON p.project_id = r.project_id
					    LEFT JOIN contract c
					        ON c.contract_id = r.contract_id
					    WHERE v.id = :validationId
					    """, nativeQuery = true)
					Optional<ValidationDetailsProjection> findValidationDetails(
					        @Param("validationId") Long validationId
					);


				// ========================================================
				// FETCH VALIDATION SITE IMAGES
				// ========================================================

				@Query(value = """
				    SELECT
				        si.id AS "id",
				        si.image_file_name AS "imageFileName",
				        si.original_file_name AS "originalFileName",
				        COALESCE(u.user_name, si.uploaded_by) AS "uploadedBy",
				        si.uploaded_at AS "uploadedAt"
				    FROM rfi_validation_site_images si
				    LEFT JOIN "user" u
				        ON u.user_id = si.uploaded_by
				    WHERE si.validation_id_fk = :validationId
				      AND si.rfi_id_fk = :rfiId
				    ORDER BY si.id ASC
				    """, nativeQuery = true)
				List<ValidationSiteImageProjection> findValidationSiteImages(
				        @Param("validationId") Long validationId,
				        @Param("rfiId") Long rfiId
				);
				
				
				
				// ========================================================
				// FETCH VALIDATION FILES
				// ========================================================

				@Query(value = """
				    SELECT
				        fu.id AS "id",
				        fu.file_name AS "fileName",
				        fu.original_file_name AS "originalFileName",
				        fu.description AS "description",
				        COALESCE(u.user_name, fu.uploaded_by) AS "uploadedBy",
				        fu.uploaded_at AS "uploadedAt"
				    FROM rfi_validation_file_uploads fu
				    LEFT JOIN "user" u
				        ON u.user_id = fu.uploaded_by
				    WHERE fu.validation_id_fk = :validationId
				      AND fu.rfi_id_fk = :rfiId
				    ORDER BY fu.id ASC
				    """, nativeQuery = true)
				List<ValidationFileProjection> findValidationFiles(
				        @Param("validationId") Long validationId,
				        @Param("rfiId") Long rfiId
				);
				
				
// To view files queries 
				
				@Query(value = """
					    SELECT image_file_name
					    FROM rfi_validation_site_images
					    WHERE id = :id
					    """, nativeQuery = true)
					String findSiteImageNameById(@Param("id") Long id);


					@Query(value = """
					    SELECT file_name
					    FROM rfi_validation_file_uploads
					    WHERE id = :id
					    """, nativeQuery = true)
					String findValidationFileNameById(@Param("id") Long id);
				
				
	
}
