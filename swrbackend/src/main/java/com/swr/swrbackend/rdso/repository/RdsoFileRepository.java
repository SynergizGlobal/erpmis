package com.swr.swrbackend.rdso.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.swr.swrbackend.rdso.entity.RdsoFile;

public interface RdsoFileRepository extends JpaRepository<RdsoFile, Long> {
	List<RdsoFile> findByDrawingIdAndCurrentTrueOrderByOriginalFileName(Long drawingId);

	/** Every version of a drawing's file - the current one first, then archived ones newest first. */
	List<RdsoFile> findByDrawingIdOrderByCurrentDescDownloadedAtDesc(Long drawingId);

	long countByCurrentTrue();

	long countByArchivedTrue();

	Optional<RdsoFile> findBySourceUrlAndSha256(String sourceUrl, String sha256);

	Optional<RdsoFile> findFirstByDrawingIdAndCurrentTrue(Long drawingId);

	/**
	 * Per-drawing file aggregate for the drawing lists, one row per drawing
	 * that has at least one file:
	 * {@code [drawingId, currentSizeBytes, currentFileId|null, currentCount, archivedCount, latestCurrentDownloadedAt|null]}.
	 * {@code currentCount} and {@code archivedCount} are independent counts
	 * (a drawing can have both a current file and an older archived one at
	 * once) - see {@link com.swr.swrbackend.rdso.dto.RdsoDrawingDto}. Lets the
	 * tables show File Size, a download link, a Current/Archived status and a
	 * date filter without an N+1 query.
	 */
	@Query("select f.drawing.id, coalesce(sum(case when f.current = true then f.fileSize else 0 end), 0), "
			+ "min(case when f.current = true then f.id end), "
			+ "sum(case when f.current = true then 1 else 0 end), "
			+ "sum(case when f.archived = true then 1 else 0 end), "
			+ "max(case when f.current = true then f.downloadedAt end) "
			+ "from RdsoFile f where f.drawing.subhead.id = :subheadId group by f.drawing.id")
	List<Object[]> currentFileAggregatesBySubhead(@Param("subheadId") Long subheadId);

	@Query("select f.drawing.id, coalesce(sum(case when f.current = true then f.fileSize else 0 end), 0), "
			+ "min(case when f.current = true then f.id end), "
			+ "sum(case when f.current = true then 1 else 0 end), "
			+ "sum(case when f.archived = true then 1 else 0 end), "
			+ "max(case when f.current = true then f.downloadedAt end) "
			+ "from RdsoFile f where f.drawing.id in :ids group by f.drawing.id")
	List<Object[]> currentFileAggregatesByDrawingIds(@Param("ids") Collection<Long> ids);
}
