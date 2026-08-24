package com.swr.swrbackend.rdso.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoSubhead;

public interface RdsoSubheadRepository extends JpaRepository<RdsoSubhead, Long> {
	List<RdsoSubhead> findByCategoryIdOrderByName(Long categoryId);

	Optional<RdsoSubhead> findBySourceUrl(String sourceUrl);

	Optional<RdsoSubhead> findByNameAndCategoryId(String name, Long categoryId);
}
