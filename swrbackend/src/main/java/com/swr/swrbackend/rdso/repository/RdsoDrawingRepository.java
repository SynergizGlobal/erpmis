package com.swr.swrbackend.rdso.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.swr.swrbackend.rdso.entity.RdsoDrawing;

public interface RdsoDrawingRepository extends JpaRepository<RdsoDrawing, Long> {
    List<RdsoDrawing> findBySubheadIdOrderByName(Long subheadId);
    java.util.Optional<RdsoDrawing> findByDrawingKey(String drawingKey);
    java.util.Optional<RdsoDrawing> findBySourceUrl(String sourceUrl);
}
