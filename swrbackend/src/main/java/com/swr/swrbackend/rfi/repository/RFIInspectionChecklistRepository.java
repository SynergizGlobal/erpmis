package com.swr.swrbackend.rfi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.rfi.dto.EnclosureChecklistDescriptionProjection;
import com.swr.swrbackend.rfi.dto.RfiChecklistItemProjection;
import com.swr.swrbackend.rfi.entity.ChecklistDescription;
import com.swr.swrbackend.rfi.entity.RFI;
import com.swr.swrbackend.rfi.entity.RFIChecklistItem;

public interface RFIInspectionChecklistRepository extends JpaRepository<RFIChecklistItem, Long> {

    Optional<RFIChecklistItem> findByRfi(RFI rfi);

    Optional<RFIChecklistItem> findByRfiAndEnclosureName(RFI inspection, String enclosureName);

    List<RFIChecklistItem> findAllByRfiAndEnclosureName(RFI inspection, String enclosureName);

    @Query(value = "select checklist_description from rfi_checklistdescription where  encloser_name = :enclosureName and \r\n"
            + "rfi_description =:rfiDesc", nativeQuery = true)
    String getChecklistDescriptin(String rfiDesc, String enclosureName);

    @Query("FROM RFIChecklistItem r where r.checklistDescription.id IN (:ids)")
    List<RFIChecklistItem> findByChecklistDescription(@Param("ids") List<Long> ids);
    
    
    @Query(value = "select work_status from rfi_inspection_details "
    		+ "where rfi_id_fk = :id and uploaded_by = :uploadedBy",nativeQuery = true)
    public Optional<Integer> getWorkStatusbyRfiIdAndUploadedby(long id,String uploadedBy);

    Optional<RFIChecklistItem>
    findByRfiAndEnclosureNameAndRfiDescriptionAndChecklistDescription(
            RFI rfi,
            String enclosureName,
            String rfiDescription,
            ChecklistDescription checklistDescription);
	
    @Query("""
    		FROM RFIChecklistItem r
    		WHERE r.checklistDescription.id IN (:ids)
    		AND r.rfi.id = :rfiId
    		AND r.rfiDescription = :rfiDescription
    		AND r.enclosureName = :enclosureName
    		""")
    		List<RFIChecklistItem> findByChecklistDescriptionAndRfi(
    		        @Param("ids") List<Long> ids,
    		        @Param("rfiId") Long rfiId,
    		        @Param("rfiDescription") String rfiDescription,
    		        @Param("enclosureName") String enclosureName);
    
    @Query(value = """
    	    SELECT
    	        c.id AS id,
    	        c.checklist_description AS checklistDescription,
    	        CASE
    	            WHEN EXISTS (
    	                SELECT 1
    	                FROM rfi_checklist_item rci
    	                WHERE rci.chk_des_id = c.id
    	            )
    	            THEN FALSE
    	            ELSE TRUE
    	        END AS canBeDeleted
    	    FROM checklist_description c
    	    WHERE c.master_id = :id
    	    ORDER BY c.id
    	    """, nativeQuery = true)
    	List<EnclosureChecklistDescriptionProjection>
    	findAllChecklistDescriptionByEnclosureMastersId(
    	        @Param("id") Long id
    	);
    
    
    @Query(value =
            "SELECT " +
            " ci.id AS id, " +
            " COALESCE(cd.checklist_description, '') AS description, " +
            " COALESCE(ci.con_status, '') AS \"contractorStatus\", " +
            " COALESCE(ci.ae_status, '') AS \"engineerStatus\", " +
            " COALESCE(ci.contractor_remark, '') AS \"contractorRemark\", " +
            " COALESCE(ci.ae_remark, '') AS \"aeRemark\", " +
            " COALESCE(CAST(ci.rfi_description_id_fk AS TEXT), '') AS \"rfiDescriptionIdFk\", " +
            " COALESCE(CAST(ci.enclosure_id_fk AS TEXT), '') AS \"enclosureIdFk\", " +
            " COALESCE(ci.rfi_description, '') AS \"rfiDescription\", " +
            " COALESCE(ci.enclosure_name, '') AS enclosure " +
            "FROM rfi_checklist_item ci " +
            "LEFT JOIN checklist_description cd ON cd.id = ci.chk_des_id " +
            "WHERE ci.rfi_id_fk = :rfiId " +
            "ORDER BY ci.rfi_description_id_fk, ci.enclosure_id_fk, ci.id",
            nativeQuery = true)
    List<RfiChecklistItemProjection> findChecklistRowsForPdf(
            @Param("rfiId") Long rfiId
    );
    
}
