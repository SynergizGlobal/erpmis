package com.swr.swrbackend.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.entity.DocumentRepository;
import com.swr.swrbackend.entity.User;

@Repository
public interface LoginRepository extends JpaRepository<User, String>{
	
	List<User> findByEmailId(String email);

	Optional<User> findByUserId(String userId);
	
	

}
