package com.swr.swrbackend.rdso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoCategory;

public interface RdsoCategoryRepository extends JpaRepository<RdsoCategory, Long> {
    java.util.Optional<RdsoCategory> findBySourceUrl(String sourceUrl);
}
