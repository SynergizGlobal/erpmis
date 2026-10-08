package com.swr.swrbackend.rdso.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoCrawlerRun;

public interface RdsoCrawlerRunRepository extends JpaRepository<RdsoCrawlerRun, Long> {
	List<RdsoCrawlerRun> findTop50ByOrderByQueuedAtDesc();

	boolean existsByStatusIn(Collection<String> statuses);

	List<RdsoCrawlerRun> findByStatusInOrderByIdDesc(Collection<String> statuses);

	/** Scoped to executionMode so a manual run never affects the scheduler's own independent cadence. */
	Optional<RdsoCrawlerRun> findTopByExecutionModeOrderByQueuedAtDesc(String executionMode);
}
