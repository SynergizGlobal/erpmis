package com.swr.swrbackend.dms.repository;

import java.util.Optional;


import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.dms.entity.Department;


public interface DMSDepartmentRepository extends JpaRepository<Department, Long>{

	Optional<Department> findByName(String name);
	
}
