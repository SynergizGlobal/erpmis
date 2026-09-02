package com.swr.swrbackend.rdso.repository;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoCrawlerRun;

public interface RdsoCrawlerRunRepository extends JpaRepository<RdsoCrawlerRun, Long> {
	List<RdsoCrawlerRun> findTop50ByOrderByQueuedAtDesc();

	boolean existsByStatusIn(Collection<String> statuses);

	List<RdsoCrawlerRun> findByStatusInOrderByIdDesc(Collection<String> statuses);
}
