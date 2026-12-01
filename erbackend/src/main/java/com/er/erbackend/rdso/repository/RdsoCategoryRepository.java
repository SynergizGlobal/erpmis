package com.er.erbackend.rdso.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.er.erbackend.rdso.entity.RdsoCategory;

public interface RdsoCategoryRepository extends JpaRepository<RdsoCategory, Long> {
	Optional<RdsoCategory> findBySourceUrl(String sourceUrl);

	Optional<RdsoCategory> findByName(String name);
}
