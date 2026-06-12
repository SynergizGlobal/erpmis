package com.swr.swrbackend.dms.repository;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.swr.swrbackend.dms.entity.CorrespondenceLetter;
import com.swr.swrbackend.dms.entity.CorrespondenceReference;
import com.swr.swrbackend.dms.entity.CorrespondenceReferenceId;
import com.swr.swrbackend.dms.entity.ReferenceLetter;

import java.util.List;

public interface CorrespondenceReferenceRepository extends JpaRepository<CorrespondenceReference, CorrespondenceReferenceId> {

	@Query("SELECT cr.referenceLetter FROM CorrespondenceReference cr " +
            "WHERE cr.correspondenceLetter.correspondenceId = :correspondenceId")
    List<ReferenceLetter> findReferenceLettersByCorrespondenceId(@Param("correspondenceId") Long correspondenceId);

	@Modifying
	@Transactional
    void deleteByCorrespondenceLetter(CorrespondenceLetter letter);

}
