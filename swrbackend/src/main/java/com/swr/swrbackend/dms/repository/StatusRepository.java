package com.swr.swrbackend.dms.repository;

 
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.swr.swrbackend.dms.entity.Status;


@Repository
public interface StatusRepository extends JpaRepository<Status, Long> {
   
	boolean existsByName(String name);
	Optional<Status> findByName(String currentStatus);
	Optional<Status> findByNameIgnoreCase(String name);
}
