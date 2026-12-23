package com.er.erbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.er.erbackend.entity.User;

@Repository
public interface RfiSwrUserRepository extends JpaRepository<User, String> {
	    
	    @Query("SELECT u FROM User u WHERE LOWER(u.userId) = LOWER(:userId)")
	    Optional<User> findByUserIdIgnoreCase(@Param("userId") String userId);
	    
	    @Query(value = "SELECT user_name FROM \"user\" WHERE user_id = :userId", nativeQuery = true)
	    public String findUserNameByUserId(@Param("userId") String userId);
	    
	    @Query(value = """
	            SELECT EXISTS (
	                SELECT 1
	                FROM "user" u
	                JOIN contractor c
	                  ON u.organization = c.contractor_id
	                JOIN contractor_specialization cs
	                  ON cs.contractor_specialization = c.contractor_specilization_fk
	                WHERE u.user_id = :userId
	                  AND cs.contractor_specialization = 'Construction Site Office'
	            )
	            """, nativeQuery = true)
	    boolean hasReopenAccess(@Param("userId") String userId);
	    
	}
