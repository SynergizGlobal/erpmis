package com.swr.swrbackend.rdso.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoFile;

public interface RdsoFileRepository extends JpaRepository<RdsoFile, Long> {
	List<RdsoFile> findByDrawingIdAndCurrentTrueOrderByOriginalFileName(Long drawingId);

	Optional<RdsoFile> findBySourceUrlAndSha256(String sourceUrl, String sha256);

	Optional<RdsoFile> findFirstByDrawingIdAndCurrentTrue(Long drawingId);
}
