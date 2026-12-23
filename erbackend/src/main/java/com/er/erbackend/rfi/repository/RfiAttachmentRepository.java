package com.er.erbackend.rfi.repository;

import com.er.erbackend.rfi.dto.RfiAttachmentDTO;
import com.er.erbackend.rfi.entity.RfiAttachments;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RfiAttachmentRepository extends Repository<RfiAttachments, Long> {

	@Query(value = """
		    SELECT
		        ra.description AS "fileDescription",
		        ra.file_name AS "attachmentFileName",
		        COALESCE(u.user_name, ra.uploaded_by) AS "uploadedBy"
		    FROM rfi_attachments ra
		    LEFT JOIN "user" u
		        ON u.user_id = ra.uploaded_by
		    WHERE ra.rfi_id_fk = :rfiId
		    ORDER BY ra.id ASC
		    """, nativeQuery = true)
		List<RfiAttachmentDTO> findAttachments(
		        @Param("rfiId") Long rfiId
		);
}