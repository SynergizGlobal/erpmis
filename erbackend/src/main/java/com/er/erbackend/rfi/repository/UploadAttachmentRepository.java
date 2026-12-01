package com.er.erbackend.rfi.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.rfi.entity.RfiAttachments;

public interface UploadAttachmentRepository extends JpaRepository<RfiAttachments, Long> {
	

}
