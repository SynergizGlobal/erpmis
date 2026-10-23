package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.dto.ContractFilterDto;
import com.swr.swrbackend.rfi.dto.GetRfiDTO;
import com.swr.swrbackend.rfi.dto.ProjectFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryFilterDto;
import com.swr.swrbackend.rfi.dto.RfiCategoryPermissionDto;
import com.swr.swrbackend.rfi.dto.UserNameEmailProjection;
import com.swr.swrbackend.rfi.entity.RfiValidation;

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
	
	List<RfiValidation> findByRfi_IdAndIsValidationCompletedTrueOrderByValidatedOnAsc(Long rfiId);
	
	
	

	@Query(value = """
		    SELECT
		        rv.validation_type,
		        COALESCE(
		            NULLIF(TRIM(rv.validated_by_user_name), ''),
		            NULLIF(TRIM(rv.sent_to_user_name), ''),
		            ''
		        ) AS validator_name,
		        COALESCE(rv.action, 'Pending') AS status,
		        TO_CHAR(rv.validated_on, 'DD-MM-YYYY HH24:MI:SS') AS validated_on,
		        rv.remarks,
		        rv.comment
		    FROM rfi_validation rv
		    WHERE rv.rfi_id_fk = :rfiId
		      AND rv.is_validation_completed = TRUE
		    ORDER BY rv.validated_on ASC
		    """, nativeQuery = true)
		List<Object[]> findCompletedValidationHistoryForInspection(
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

					        rv.validation_authority AS valdationAuth,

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

					        rv.validation_authority AS valdationAuth,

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

					        rv.validation_authority AS valdationAuth,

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

					        rv.validation_authority AS valdationAuth,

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

				        c.contract_name AS contractName

				    FROM rfi_data r

				    JOIN contract c ON r.contract_id = c.contract_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND c.contract_name IS NOT NULL

				      AND c.contract_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_name

				    """, nativeQuery = true)

				List<ContractFilterDto> getValidationContractsItAdmin(
			        @Param("rfiId") Long rfiId,
			        @Param("projectId") String projectId,

				        @Param("rfiCategory") String rfiCategory);

				// 2. DATA ADMIN / HOD

				@Query(value = """

				    SELECT DISTINCT

				        c.contract_id AS contractId,

				        c.contract_name AS contractName

				    FROM rfi_data r

				    JOIN contract c ON r.contract_id = c.contract_id

				    JOIN rfi_validation rv ON r.id = rv.rfi_id_fk

				    WHERE (r.is_deleted = false OR r.is_deleted IS NULL)
			      AND (:rfiId IS NULL OR r.id = CAST(:rfiId AS BIGINT))

				      AND r.contract_id IN (:contracts)

				      AND c.contract_name IS NOT NULL

				      AND c.contract_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_name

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

				        c.contract_name AS contractName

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

				      AND c.contract_name IS NOT NULL

				      AND c.contract_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_name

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

				        c.contract_name AS contractName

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

				      AND c.contract_name IS NOT NULL

				      AND c.contract_name <> ''

				      AND (:projectId IS NULL OR r.project_id = :projectId)

				      AND (:rfiCategory IS NULL

				           OR r.rfi_category::text = :rfiCategory)

				    ORDER BY c.contract_name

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

		

	
}
