package com.swr.swrbackend.rdso.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.swr.swrbackend.rdso.entity.RdsoDrawing;

public interface RdsoDrawingRepository extends JpaRepository<RdsoDrawing, Long> {
	List<RdsoDrawing> findBySubheadIdOrderByName(Long subheadId);

	Optional<RdsoDrawing> findByDrawingKey(String drawingKey);

	Optional<RdsoDrawing> findBySourceUrl(String sourceUrl);

	/** Drawings still awaiting another retry-round attempt - see {@link RdsoDrawing#isRetryPending()}. */
	List<RdsoDrawing> findByRetryPendingTrue();

	/**
	 * Catalog-wide drawing search. Either parameter may be null:
	 * <ul>
	 * <li>{@code q} null - every drawing in the given category;</li>
	 * <li>{@code categoryId} null - every drawing whose number / title /
	 * description matches {@code q};</li>
	 * <li>both set - matches within that one category.</li>
	 * </ul>
	 * {@code q} must already be lower-cased and wrapped in {@code %...%}.
	 */
	@Query("select d from RdsoDrawing d join fetch d.subhead sh join fetch sh.category c "
			+ "where (:categoryId is null or c.id = :categoryId) and (:q is null or "
			+ "lower(d.drawingKey) like :q or lower(d.name) like :q or lower(coalesce(d.description, '')) like :q) "
			+ "order by c.name, sh.name, d.name")
	List<RdsoDrawing> search(@Param("q") String q, @Param("categoryId") Long categoryId, Pageable pageable);

	/**
	 * Every drawing matching {@code q} / {@code categoryId} (both optional),
	 * with subhead + category fetched, ordered category → subhead → number.
	 * Used by the Revision Monitor, which then filters by status/date and
	 * paginates in the service (the catalog is only a few thousand rows).
	 */
	@Query("select d from RdsoDrawing d join fetch d.subhead sh join fetch sh.category c "
			+ "where (:categoryId is null or c.id = :categoryId) and (:q is null or "
			+ "lower(d.drawingKey) like :q or lower(d.name) like :q or lower(coalesce(d.description, '')) like :q) "
			+ "order by c.name, sh.name, d.name")
	List<RdsoDrawing> registerMatching(@Param("q") String q, @Param("categoryId") Long categoryId);
}
