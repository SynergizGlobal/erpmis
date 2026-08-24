package com.swr.swrbackend.rdso.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoPost;

public interface RdsoPostRepository extends JpaRepository<RdsoPost, Long> {
	List<RdsoPost> findByDrawingIdOrderByCreatedAtAsc(Long drawingId);

	List<RdsoPost> findByDrawingIdAndPostTypeOrderByCreatedAtAsc(Long drawingId, String postType);
}
