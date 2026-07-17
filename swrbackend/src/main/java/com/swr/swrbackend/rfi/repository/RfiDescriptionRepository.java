package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.rfi.entity.RfiDescription;

@Repository
public interface RfiDescriptionRepository extends  JpaRepository<RfiDescription, Integer>{
	
	@Query("SELECT r FROM RfiDescription r WHERE r.activity IN :activities")
	List<RfiDescription> findByActivity(@Param("activities") List<String> activities);

}
