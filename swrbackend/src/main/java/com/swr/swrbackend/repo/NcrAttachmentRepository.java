package com.swr.swrbackend.repo;

import com.swr.swrbackend.entity.NcrAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NcrAttachmentRepository extends JpaRepository<NcrAttachment, Long> {
    List<NcrAttachment> findByNcrObservationId(Long ncrObservationId);
}
