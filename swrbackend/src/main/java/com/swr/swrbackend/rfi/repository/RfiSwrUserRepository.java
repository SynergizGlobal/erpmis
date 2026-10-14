package com.swr.swrbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.User;

@Repository
public interface RfiSwrUserRepository extends JpaRepository<User, String> {
	    
	    @Query("SELECT u FROM User u WHERE LOWER(u.userId) = LOWER(:userId)")
	    Optional<User> findByUserIdIgnoreCase(@Param("userId") String userId);
	    
	    @Query(value = "SELECT user_name FROM \"user\" WHERE user_id = :userId", nativeQuery = true)
	    public String findUserNameByUserId(@Param("userId") String userId);

	    @Query(value = "SELECT u.* " +
	            "FROM user_permissions up " +
	            "LEFT JOIN \"user\" u ON u.user_id = up.user_id " +
	            "WHERE up.permission_type = 'work' AND up.can_inspect = true",
	    nativeQuery = true)
	List<User> findWorkInspectionRepresentatives();
	    
	    
	    @Query(value = "SELECT u.* " +
	            "FROM user_permissions up " +
	            "LEFT JOIN \"user\" u ON u.user_id = up.user_id " +
	            "WHERE up.permission_type = 'material' AND up.can_inspect = true",
	    nativeQuery = true)
	List<User> findMaterialInspectionRepresentatives();
	    
	    
	    @Query(value = "SELECT u.* " +
	            "FROM user_permissions up " +
	            "LEFT JOIN \"user\" u ON u.user_id = up.user_id " +
	            "WHERE up.permission_type = 'quality' AND up.can_inspect = true",
	    nativeQuery = true)
	List<User> findQualityOrSafetyInspectionRepresentatives();
	    
	    
	}
