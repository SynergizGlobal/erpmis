package com.swr.swrbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.rfi.dto.ChecklistProjection;
import com.swr.swrbackend.rfi.dto.ChecklistTableDataDTO;
import com.swr.swrbackend.rfi.entity.ChecklistDescription;

public interface ChecklistDescriptionRepository extends JpaRepository<ChecklistDescription, Long> {

    @Query("select c FROM ChecklistDescription c JOIN FETCH c.enclosureMasters e where e.id=:id")
    List<ChecklistDescription> findAllChecklistDescriptionByEnclosureMastersId(@Param("id") Long id);

    @Query(value = """
            SELECT
                m.id as id,
                m.encloser_name as enclosername,
                m.action as action,
                m.check_list_title as checklisttitle,
                COALESCE(d.checklist_description, 'N/A') as checklistDescription
            FROM rfi_enclosure_master m
            LEFT JOIN checklist_description d ON m.id = d.master_id
            WHERE m.encloser_name = :encloserName
            ORDER BY m.id
            """, nativeQuery = true)
    List<ChecklistProjection> findAllWithConditionalChecklistDescription(@Param("encloserName") String encloserName);

    @Query("SELECT m.id as id,c.id as checklistId,m.encloserName as enclosername,m.checkListTitle as checklisttitle," +
            "COALESCE(c.checklistDescription, 'N/A') as checklistDescription FROM ChecklistDescription c LEFT JOIN c.enclosureMasters m WHERE m.encloserName=:encloserName ORDER BY c.id")
    List<ChecklistProjection> findAllChecklistDescriptionByName(@Param("encloserName") String encloserName);
    
    
 
    @Query(value = """
    	    SELECT
    	        ci.rfi_description AS "rfiDescription",
    	        ci.enclosure_name AS "enclosureName",
    	        ci.grade_of_concrete AS "gradeOfConcrete",
    	        cd.checklist_description AS "checklistDescription",
    	        ci.con_status AS "conStatus",
    	        ci.ae_status AS "aeStatus",
    	        ci.contractor_remark AS "contractorRemark",
    	        ci.ae_remark AS "aeRemark"
    	    FROM rfi_checklist_item ci
    	    JOIN checklist_description cd
    	        ON cd.id = ci.chk_des_id
    	    WHERE ci.rfi_id_fk = :rfiId
    	    ORDER BY ci.rfi_description, ci.enclosure_name
    	    """,
    	    nativeQuery = true)
    	List<ChecklistTableDataDTO> findChecklistItemsByRfiId(
    	        @Param("rfiId") Long rfiId);
    
    
    @Query("""
    	    SELECT c
    	    FROM ChecklistDescription c
    	    WHERE c.enclosureMasters.id = :masterId
    	      AND LOWER(TRIM(c.checklistDescription))
    	          IN :checklistDescriptions
    	""")
    	List<ChecklistDescription> findExistingChecklistDescriptions(
    	        @Param("masterId") Long masterId,
    	        @Param("checklistDescriptions")
    	        List<String> checklistDescriptions
    	);
    
    
    }

