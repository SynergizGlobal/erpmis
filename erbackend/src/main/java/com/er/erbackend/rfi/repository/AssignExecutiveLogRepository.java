package com.er.erbackend.rfi.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.er.erbackend.rfi.dto.ContractInfoProjection;
import com.er.erbackend.rfi.dto.ProjectDTO;
import com.er.erbackend.rfi.dto.StructureFilterDto;
import com.er.erbackend.rfi.dto.StructureTypesFilterDto;
import com.er.erbackend.rfi.entity.AssignExecutiveLog;

import jakarta.transaction.Transactional;

@Repository
public interface AssignExecutiveLogRepository extends JpaRepository<AssignExecutiveLog, Long> {
	

	@Query(value = """
		    SELECT
		        a.id,
		        p.project_name AS project,
		        c.contract_short_name AS contract,
		        COALESCE(s.structure_type_fk, a.structure_type) AS structure_type,
		        COALESCE(s.structure, a.structure) AS structure,
		        a.assigned_person_client
		    FROM (
		        SELECT
		            log.*,
		            ROW_NUMBER() OVER (
		                PARTITION BY
		                    log.contract_id,
		                    log.structure_type,
		                    log.structure_id
		                ORDER BY
		                    log.assigned_at DESC,
		                    log.id DESC
		            ) AS rn
		        FROM assign_executive_log log
		    ) a
		    LEFT JOIN contract c
		        ON c.contract_id = a.contract_id
		    LEFT JOIN project p
		        ON p.project_id = c.project_id_fk
		    LEFT JOIN structure s
		        ON s.structure_id = CASE
		            WHEN TRIM(COALESCE(a.structure_id, '')) ~ '^[0-9]+$'
		            THEN TRIM(a.structure_id)::INTEGER
		            ELSE NULL
		        END
		    WHERE a.rn = 1
		    ORDER BY a.assigned_at DESC
		    """, nativeQuery = true)
		List<Object[]> findLatestAssignments();


		@Query(value = """
		    SELECT
		        a.id,
		        p.project_name AS project,
		        c.contract_short_name AS contract,
		        COALESCE(s.structure_type_fk, a.structure_type) AS structure_type,
		        COALESCE(s.structure, a.structure) AS structure,
		        a.assigned_person_client
		    FROM (
		        SELECT
		            log.*,
		            ROW_NUMBER() OVER (
		                PARTITION BY
		                    log.contract_id,
		                    log.structure_type,
		                    log.structure_id
		                ORDER BY
		                    log.assigned_at DESC,
		                    log.id DESC
		            ) AS rn
		        FROM assign_executive_log log
		        WHERE log.contract_id::TEXT IN (:contractIds)
		    ) a
		    LEFT JOIN contract c
		        ON c.contract_id = a.contract_id
		    LEFT JOIN project p
		        ON p.project_id = c.project_id_fk
		    LEFT JOIN structure s
		        ON s.structure_id = CASE
		            WHEN TRIM(COALESCE(a.structure_id, '')) ~ '^[0-9]+$'
		            THEN TRIM(a.structure_id)::INTEGER
		            ELSE NULL
		        END
		    WHERE a.rn = 1
		    ORDER BY a.assigned_at DESC
		    """, nativeQuery = true)
		List<Object[]> findLatestAssignmentsByContractIds(
		    @Param("contractIds") List<String> contractIds
		);
	
	AssignExecutiveLog findTopByContractIdAndStructureTypeAndStructureOrderByAssignedAtDesc(String contractId,
			String structureType, String structure);
	
	AssignExecutiveLog findTopByContractIdAndStructureTypeAndStructureIdOrderByAssignedAtDesc(String contractId,
			String structureType, String structureId);
	
	@Query(value = "SELECT id FROM rfi_data WHERE " +
	        "status = 'CREATED' " +
	        "AND Structure_Type = :structureType " +
	        "AND structure = :Structure " +
	        "AND contract_id = :ContractId " +
	        "AND rfi_category IN ('WORK', 'QUALITY_OR_SAFETY')",
	        nativeQuery = true)
	List<Long> getRfiIdsByStructureTypeAndStructure(
	        String structureType,
	        String Structure,
	        String ContractId
	);

//	@Modifying
//	@Transactional
//	@Query(value = "DELETE a\r\n"
//			+ "FROM assign_executive_log a\r\n"
//			+ "INNER JOIN assign_executive_log b\r\n"
//			+ "  ON a.contract_id = b.contract_id\r\n"
//			+ " AND a.structure = b.structure\r\n"
//			+ " AND a.structure_type = b.structure_type\r\n"
//			+ "WHERE b.id = :id",nativeQuery = true)
//	int deleteAssignExecutiveLogById(String id);
	
	

	@Modifying
	@Transactional
	@Query(value = """
	    DELETE FROM assign_executive_log a
	    USING assign_executive_log b
	    WHERE a.contract_id = b.contract_id
	      AND a.structure = b.structure
	      AND a.structure_type = b.structure_type
	      AND b.id = :id
	    """, nativeQuery = true)
	int deleteAssignExecutiveLogById(@Param("id") Long id);
	
	
	


	
	
	
	// IT Admin: projects having at least one contract with a valid structure.
	@Query(value = """
	    SELECT DISTINCT
	        p.project_name,
	        p.project_id
	    FROM project p
	    INNER JOIN contract c
	        ON c.project_id_fk = p.project_id
	    WHERE EXISTS (
	        SELECT 1
	        FROM structure s
	        WHERE s.contract_id_fk = c.contract_id
	          AND s.structure IS NOT NULL
	          AND TRIM(s.structure) <> ''
	          AND s.structure_type_fk IS NOT NULL
	    )
	    ORDER BY p.project_id ASC
	    """, nativeQuery = true)
	List<ProjectDTO> findDistinctProjectNames();


	// Data Admin: only assigned projects having at least one valid structure.
	@Query(value = """
	    SELECT DISTINCT
	        p.project_name,
	        p.project_id
	    FROM project p
	    INNER JOIN contract c
	        ON c.project_id_fk = p.project_id
	    WHERE c.contract_id IN (:contractIds)
	      AND EXISTS (
	          SELECT 1
	          FROM structure s
	          WHERE s.contract_id_fk = c.contract_id
	            AND s.structure IS NOT NULL
	            AND TRIM(s.structure) <> ''
	            AND s.structure_type_fk IS NOT NULL
	      )
	    ORDER BY p.project_id ASC
	    """, nativeQuery = true)
	List<ProjectDTO> findDistinctProjectNamesByContractIds(
	    @Param("contractIds") List<String> contractIds
	);
	
	
	
	// IT Admin: contracts having at least one valid structure,
	@Query(value = """
		    SELECT DISTINCT
		        c.contract_short_name AS contractShortName,
		        c.contract_id AS contractIdFk,
		        c.dy_hod_user_id_fk AS dyHodUserId
		    FROM contract c
		    WHERE (
		        :filterByProject = false
		        OR c.project_id_fk IN (:projectIds)
		    )
		    AND EXISTS (
		        SELECT 1
		        FROM structure s
		        WHERE s.contract_id_fk = c.contract_id
		          AND s.structure IS NOT NULL
		          AND TRIM(s.structure) <> ''
		          AND s.structure_type_fk IS NOT NULL
		          AND TRIM(s.structure_type_fk) <> ''
		    )
		    ORDER BY c.contract_short_name
		    """, nativeQuery = true)
		List<ContractInfoProjection> findContractInfoByProjectId(
		    @Param("projectIds") List<String> projectIds,
		    @Param("filterByProject") boolean filterByProject
		);


	// Data Admin: assigned contracts having at least one valid structure,
	@Query(value = """
		    SELECT DISTINCT
		        c.contract_short_name AS contractShortName,
		        c.contract_id AS contractIdFk,
		        c.dy_hod_user_id_fk AS dyHodUserId
		    FROM contract c
		    WHERE c.contract_id IN (:contractIds)
		      AND (
		          :filterByProject = false
		          OR c.project_id_fk IN (:projectIds)
		      )
		      AND EXISTS (
		          SELECT 1
		          FROM structure s
		          WHERE s.contract_id_fk = c.contract_id
		            AND s.structure IS NOT NULL
		            AND TRIM(s.structure) <> ''
		            AND s.structure_type_fk IS NOT NULL
		            AND TRIM(s.structure_type_fk) <> ''
		      )
		    ORDER BY c.contract_short_name
		    """, nativeQuery = true)
		List<ContractInfoProjection> findContractInfoByProjectIdAndContractIds(
		    @Param("projectIds") List<String> projectIds,
		    @Param("filterByProject") boolean filterByProject,
		    @Param("contractIds") List<String> contractIds
		);
	
	
	@Query(value = """
		    SELECT DISTINCT
		        u.user_name,
		        u.user_id,
		        d.department_name
		    FROM user_permissions up
		    INNER JOIN "user" u
		        ON u.user_id = up.user_id
		    LEFT JOIN department d
		        ON d.department = u.department_fk
		    INNER JOIN contract_executive ce
		        ON ce.executive_user_id_fk = u.user_id
		    WHERE up.module_name = 'RFI'
		      AND up.can_verify = TRUE
		      AND LOWER(TRIM(up.permission_type))
		          IN ('work', 'quality_or_safety')
		      AND ce.contract_id_fk IN (:contractIds)
		    ORDER BY u.user_name
		    """, nativeQuery = true)
		List<Object[]> getExcecutives(
		    @Param("contractIds") List<String> contractIds
		);
	
	
		@Query(value = """
			    SELECT
			        MIN(TRIM(s.structure_type_fk)) AS structureType
			    FROM structure s
			    WHERE s.contract_id_fk IN (:contractIds)
			      AND s.structure_type_fk IS NOT NULL
			      AND TRIM(s.structure_type_fk) <> ''
			      AND s.structure IS NOT NULL
			      AND TRIM(s.structure) <> ''
			    GROUP BY LOWER(TRIM(s.structure_type_fk))
			    ORDER BY MIN(LOWER(TRIM(s.structure_type_fk)))
			    """, nativeQuery = true)
			List<StructureTypesFilterDto> findStructureTypeByContractIds(
			        @Param("contractIds") List<String> contractIds
			);
	
	
	
		@Query(value = """
			    SELECT DISTINCT
			        s.contract_id_fk,
			        s.structure_type_fk,
			        s.structure_id,
			        s.structure
			    FROM structure s
			    WHERE s.contract_id_fk IN (:contractIds)
			      AND LOWER(TRIM(s.structure_type_fk)) IN (:structureTypes)
			      AND s.structure IS NOT NULL
			      AND TRIM(s.structure) <> ''
			    ORDER BY
			        s.contract_id_fk,
			        s.structure_type_fk,
			        s.structure
			    """, nativeQuery = true)
			List<Object[]> findStructureByStructureTypesAndContractIds(
			        @Param("contractIds") List<String> contractIds,
			        @Param("structureTypes") List<String> structureTypes
			);

}
