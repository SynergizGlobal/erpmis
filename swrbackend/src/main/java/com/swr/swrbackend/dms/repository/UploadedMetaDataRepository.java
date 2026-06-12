package com.swr.swrbackend.dms.repository;


import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.swr.swrbackend.dms.entity.UploadedMetaData;

@Repository
public interface UploadedMetaDataRepository extends JpaRepository<UploadedMetaData, Long>{
	@Query("SELECT u FROM UploadedMetaData u WHERE u.uploadedBy = :userId AND (u.processed IS NULL OR u.processed <> true)")
	List<UploadedMetaData> findByUserIdNotProcessed(@Param("userId") String userId);

	
	@Query("SELECT u FROM UploadedMetaData u " +
		       "LEFT JOIN FETCH u.metadatas m " +
		       "LEFT JOIN FETCH m.folder " +
		       "LEFT JOIN FETCH m.subFolder " +
		       "LEFT JOIN FETCH m.department " +
		       "LEFT JOIN FETCH m.currentStatus " +
		       "WHERE u.id = :id")
	    Optional<UploadedMetaData> findByIdWithMetadatas(@Param("id") Long id);
}
