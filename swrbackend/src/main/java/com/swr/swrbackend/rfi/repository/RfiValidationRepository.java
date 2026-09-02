package com.swr.swrbackend.rfi.repository;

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
	
	
}
