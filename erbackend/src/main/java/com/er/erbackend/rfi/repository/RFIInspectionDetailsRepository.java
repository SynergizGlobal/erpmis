package com.er.erbackend.rfi.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.rfi.entity.RFI;
import com.er.erbackend.rfi.entity.RFIInspectionDetails;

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
	
	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.uploadedBy = :uploadedBy AND i.workStatus = com.er.erbackend.rfi.constants.InspectionWorkFlowStatus.draft")
	List<RFIInspectionDetails> findDraftInspections(@Param("uploadedBy") String uploadedBy);

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.uploadedBy = :uploadedBy AND i.workStatus = com.er.erbackend.rfi.constants.InspectionWorkFlowStatus.SUBMITTED")
	List<RFIInspectionDetails> findSubmittedByContractor(@Param("uploadedBy") String uploadedBy);

	@Query("SELECT i FROM RFIInspectionDetails i WHERE i.workStatus = com.er.erbackend.rfi.constants.InspectionWorkFlowStatus.SUBMITTED")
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
	
//	@Modifying
//	@Query(value = """
//	    WITH inserted AS (
//	        INSERT INTO p6_activity_progress (
//	            progress_date,
//	            p6_activity_id_fk,
//	            completed_scope,
//	            created_date,
//	            created_by_user_id_fk,
//	            remarks
//	        )
//	        SELECT
//	            r.date_of_submission,
//	            m.activity_id_fk,
//	            m.total_qty,
//	            CURRENT_TIMESTAMP,
//	            :userId,
//	            'from RFI - ' || CAST(r.id AS TEXT)
//	        FROM rfi_data r
//	        JOIN measurements m ON m.rfi_id_fk = r.id
//	        WHERE r.id = :Id
//	          AND r.status = 'INSPECTION_DONE'
//	          AND r.is_deleted = FALSE
//	          AND r.rfi_category = 'WORK'
//	          AND m.activity_id_fk IS NOT NULL
//	          AND m.total_qty IS NOT NULL
//	        RETURNING p6_activity_id_fk
//	    )
//	    SELECT DISTINCT p6_activity_id_fk
//	    FROM inserted
//	    """, nativeQuery = true)
//	List<Long> addP6ActivityProgress(
//	        @Param("Id") long Id,
//	        @Param("userId") String userId
//	);
//	
	
	
	@Modifying
	@Query(value = """
	    WITH inserted AS (
	        INSERT INTO p6_activity_progress (
	            progress_date,
	            p6_activity_id_fk,
	            completed_scope,
	            created_date,
	            created_by_user_id_fk,
	            remarks
	        )
	        SELECT
	            r.date_of_submission,
	            p.p6_activity_id,
	            m.total_qty,
	            CURRENT_TIMESTAMP,
	            'PMIS_IT_001',
	            'from RFI - ' || CAST(r.id AS TEXT)
	        FROM rfi_data r
	        JOIN measurements m ON m.rfi_id_fk = r.id
	        JOIN p6_activities p
	            ON p.structure_id_fk = r.structure_id
	           AND p.component = r.component
	           AND p.component_id = r.element
	           AND p.contract_id_fk = r.contract_id
	        WHERE r.id = :Id
	          AND LOWER(TRIM(r.structure_type))
	              IN ('earthwork', 'earth work', 'blanketing', 'track work')
	          AND r.status = 'INSPECTION_DONE'
	          AND r.is_deleted = FALSE
	          AND r.rfi_category = 'WORK'
	          AND m.total_qty IS NOT NULL
	          -- skip quantities already cleared in Activity Register > Clear Actuals
	          AND NOT EXISTS (SELECT 1 FROM p6_activity_actuals_clear c
	                          WHERE c.rfi_id_fk = r.id AND c.p6_activity_id_fk = p.p6_activity_id)
	        RETURNING p6_activity_id_fk
	    )
	    SELECT DISTINCT p6_activity_id_fk
	    FROM inserted
	    """, nativeQuery = true)
	List<Long> addP6ActivityProgressForEarthWorkORBlanketing(
	        @Param("Id") long Id);
	
	
	
	
	@Transactional
	@Query(value = """
	    WITH inserted AS (
	        INSERT INTO p6_activity_progress (
	            progress_date,
	            p6_activity_id_fk,
	            completed_scope,
	            created_date,
	            created_by_user_id_fk,
	            remarks
	        )
	        SELECT
	            r.date_of_submission,
	            m.activity_id_fk,
	            m.total_qty,
	            CURRENT_TIMESTAMP,
	            :userId,
	            'from RFI - ' || CAST(r.id AS TEXT)
	        FROM rfi_data r
	        JOIN measurements m ON m.rfi_id_fk = r.id
	        WHERE r.id = :Id
	          AND r.status = 'INSPECTION_DONE'
	          AND r.is_deleted = FALSE
	          AND r.rfi_category = 'WORK'
	          AND m.activity_id_fk IS NOT NULL
	          AND m.total_qty IS NOT NULL
	          -- skip quantities already cleared in Activity Register > Clear Actuals
	          -- (a shared RFI that is reopened and closed again must not bring them back)
	          AND NOT EXISTS (SELECT 1 FROM p6_activity_actuals_clear c
	                          WHERE c.rfi_id_fk = r.id AND c.p6_activity_id_fk = m.activity_id_fk)
	        RETURNING p6_activity_id_fk
	    )
	    SELECT DISTINCT p6_activity_id_fk
	    FROM inserted
	    """, nativeQuery = true)
	List<Long> addP6ActivityProgress(
	        @Param("Id") long Id,
	        @Param("userId") String userId
	);
	
	@Modifying
	@Query(value = """
	    UPDATE p6_activities p
	    SET completed = (
	        SELECT COALESCE(SUM(pg.completed_scope), 0)
	        FROM p6_activity_progress pg
	        WHERE pg.p6_activity_id_fk = p.p6_activity_id
	    )
	    WHERE p.p6_activity_id IN (:activityIds)
	    """, nativeQuery = true)
	int updateP6ActivityCompletedFromProgress(
	        @Param("activityIds") List<Long> activityIds);
	
	
	@Modifying
	@Query(value = """
	    DELETE FROM p6_activity_progress
	    WHERE remarks = 'from RFI - ' || CAST(:rfiId AS TEXT)
	    """, nativeQuery = true)
	int deleteProgressByRfiId(@Param("rfiId") Long rfiId);
	
	
}
