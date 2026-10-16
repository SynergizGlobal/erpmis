package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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

	
}
