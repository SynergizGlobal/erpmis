package com.swr.swrbackend.rfi.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swr.swrbackend.rfi.entity.RfiAttachments;

public interface UploadAttachmentRepository extends JpaRepository<RfiAttachments, Long> {
	

}
