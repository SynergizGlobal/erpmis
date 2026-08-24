package com.swr.swrbackend.rfi.repository;

import com.swr.swrbackend.rfi.dto.RfiAttachmentDTO;
import com.swr.swrbackend.rfi.entity.RfiAttachments;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RfiAttachmentRepository extends Repository<RfiAttachments, Long> {

    @Query(value = """
        SELECT
            description AS "fileDescription",
            file_name AS "attachmentFileName"

        FROM rfi_attachments

        WHERE rfi_id_fk = :rfiId

        """, nativeQuery = true)
    List<RfiAttachmentDTO> findAttachments(
            @Param("rfiId") Long rfiId
    );
}