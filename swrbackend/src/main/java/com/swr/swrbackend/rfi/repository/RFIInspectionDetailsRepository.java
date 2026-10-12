package com.swr.swrbackend.rfi.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIInspectionDetails;

import jakarta.transaction.Transactional;

public interface RFIInspectionDetailsRepository extends JpaRepository<RFIInspectionDetails, Long> {

	Optional<RFIInspectionDetails> findByRfiId(Long rfiId);

	List<RFIInspectionDetails> findByRfi_Id(Long rfiId);

	@Query(value = "SELECT site_image FROM rfi_inspection_details WHERE rfi_id_fk = :id AND uploaded_by= :uploadedBy", nativeQuery = true)
	public List<String> findSiteImagesByIdAndUploader(@Param("id") Long id, @Param("uploadedBy") String uploadedBy);

	Optional<RFIInspectionDetails> findByRfiAndUploadedBy(RFI rfi, String uploadedBy);
	
	@Query(value = "select * from rfi_inspection_details where rfi_id_fk = "
			+ ":rfiId AND uploaded_by = :uploadedBy", nativeQuery = true)
	Optional<RFIInspectionDetails> findByRfiIdAndUploadedBy(Long rfiId, String uploadedBy);
	
	Optional<RFIInspectionDetails> findByRfi_IdAndUploadedBy(Long rfiId, String uploadedBy);


	@Query(value = "SELECT site_image FROM rfi_inspection_details WHERE rfi_id_fk = :id AND uploaded_by='Engg'", nativeQuery = true)
	public List<String> findSiteImagesByIdAndUploadedByClient(@Param("id") Long id);

	@Query(value = "SELECT site_image FROM rfi_inspection_details WHERE rfi_id_fk = :id AND uploaded_by!='Engg'", nativeQuery = true)
	public List<String> findSiteImagesByIdAndUploadedByContractor(@Param("id") Long id);

	@Query(value = "SELECT * FROM rfi_inspection_details WHERE rfi_id_fk = :rfiId ORDER BY id DESC LIMIT 1", nativeQuery = true)
	Optional<RFIInspectionDetails> findLatestByRfiId(@Param("rfiId") Long rfiId);

	   @Query("SELECT i FROM RFIInspectionDetails i WHERE i.rfi.id = :rfiId ORDER BY i.id DESC")
	   Optional<RFIInspectionDetails> findTopByRfiIdOrderByIdDesc(Long rfiId);
	
	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.uploadedBy = :uploadedBy AND i.workStatus = com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus.draft")
	List<RFIInspectionDetails> findDraftInspections(@Param("uploadedBy") String uploadedBy);

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.uploadedBy = :uploadedBy AND i.workStatus = com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus.SUBMITTED")
	List<RFIInspectionDetails> findSubmittedByContractor(@Param("uploadedBy") String uploadedBy);

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.workStatus = com.swr.swrbackend.rfi.constants.InspectionWorkFlowStatus.SUBMITTED")
	List<RFIInspectionDetails> findAllSubmitted();

	@Query("SELECT i FROM RFIInspectionDetails i")
	List<RFIInspectionDetails> findAllInspections();

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.rfi.id = :rfiId ORDER BY i.id DESC")
	List<RFIInspectionDetails> findInspectionsByRfiId(@Param("rfiId") Long rfiId);

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.rfi.id = :rfiId")
	List<RFIInspectionDetails> findAllByRfiId(@Param("rfiId") Long rfiId);

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.rfi.id = :rfiId AND i.uploadedBy = 'Engg'")
	List<RFIInspectionDetails> findEngineerInspectionsByRfiId(@Param("rfiId") Long rfiId);

    Optional<RFIInspectionDetails> findTopByRfi_IdOrderByIdDesc(Long rfiId);
    
	
	@Query(value = "select site_image from rfi_inspection_details where rfi_id_fk  = :rfiId  and uploaded_by = :uploadedBy ", nativeQuery = true)
	Optional<String> getSiteImagesFilepath(long rfiId, String uploadedBy);
	
	@Modifying
	@Transactional
	@Query(value = """
		update rfi_inspection_details
		set site_image = :siteImage
		where rfi_id_fk = :rfiId
		  and uploaded_by = :uploadedBy
		""", nativeQuery = true)
	void updateSiteImages(
			@Param("rfiId") long rfiId,
			@Param("uploadedBy") String uploadedBy,
			@Param("siteImage") String siteImage
	);
	
	@Modifying
	@Transactional
	@Query(value = """
	    INSERT INTO p6_activity_progress
	        (
	            progress_date,
	            p6_activity_id_fk,
	            completed_scope,
	            created_date,
	            created_by_user_id_fk,
	            remarks
	        )
	    SELECT
	        :createdAt,
	        p.p6_activity_id,
	        :totalQty,
	        :now,
	        :userId,
	        'from RFI - ' || CAST(:Id AS text) AS remarks 
	    FROM p6_activities p
	    INNER JOIN structure s
	        ON s.structure_id = p.structure_id_fk
	    WHERE s.structure_id = (
	        SELECT structure_id
	        FROM rfi_data
	        WHERE id = :Id
	    )
	    AND s.structure_type_fk = (
	        SELECT structure_type
	        FROM rfi_data
	        WHERE id = :Id
	    )
	    AND p.component = (
	        SELECT component
	        FROM rfi_data
	        WHERE id = :Id
	    )
	    AND p.component_id = (
	        SELECT element
	        FROM rfi_data
	        WHERE id = :Id
	    )
	    """, nativeQuery = true)
	void addP6ActivityProgressForEarthWorkORBlanketing(
	    @Param("createdAt") LocalDate createdAt,
	    @Param("totalQty") Double totalQty,
	    @Param("now") LocalDateTime now,
	    @Param("userId") String userId,
	    @Param("Id") long Id
	);
	
	@Modifying
	@Transactional
	@Query(value = """
	    INSERT INTO p6_activity_progress
	    (
	        progress_date,
	        p6_activity_id_fk,
	        completed_scope,
	        created_date,
	        created_by_user_id_fk,
	        remarks
	    )
	    SELECT
	        :createdAt,
	        m.activity_id_fk,
	        m.total_qty,
	        :now,
	        :userId,
	        'from RFI - ' || CAST(:Id AS text)
	    FROM measurements m
	    WHERE m.rfi_id_fk = :Id
	      AND m.activity_id_fk IS NOT NULL
	      AND m.total_qty IS NOT NULL
	    """, nativeQuery = true)
	void addP6ActivityProgress(
	        @Param("createdAt") LocalDate createdAt,
	        @Param("now") LocalDateTime now,
	        @Param("userId") String userId,
	        @Param("Id") long Id
	);
}
