package com.er.erbackend.repo;

import com.er.erbackend.entity.NcrAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NcrAttachmentRepository extends JpaRepository<NcrAttachment, Long> {
    List<NcrAttachment> findByNcrObservationId(Long ncrObservationId);
}
