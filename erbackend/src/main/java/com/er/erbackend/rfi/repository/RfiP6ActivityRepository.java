package com.er.erbackend.rfi.repository;


import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.er.erbackend.entity.P6Activity;
import com.er.erbackend.rfi.dto.ExecutiveDTO;
import com.er.erbackend.rfi.dto.PmisP6ActivityDTO;
import com.er.erbackend.rfi.dto.TaskCodeRequestDto;

public interface RfiP6ActivityRepository extends JpaRepository<P6Activity, Integer> {

	@Query(value = """
						   SELECT component AS strip_chart_component
			FROM p6_activities a
			LEFT JOIN structure s ON s.structure_id = a.structure_id_fk
			WHERE
			    component IS NOT NULL
			    AND component <> ''
			    AND (component_details != 'OBC' OR component_details IS NULL)
			    AND a.contract_id_fk = :contractId
			    AND structure_type_fk = :structureType
			    AND structure = :structure
			GROUP BY component;
						    """, nativeQuery = true)
	List<String> findComponentByStructureTypeAndContractIdAndStructure(@Param("structureType") String structureType,
			@Param("contractId") String contractId, @Param("structure") String structure);

	@Query(value = """
									   	SELECT DISTINCT
			    component_id AS strip_chart_component_id_name
			FROM p6_activities a
			LEFT JOIN structure s ON s.structure_id = a.structure_id_fk
			WHERE component_id IS NOT NULL
			  AND (component_details != 'OBC' OR component_details IS NULL)
			  AND component_id <> ''
			  AND a.contract_id_fk = :contractId
			  AND s.structure_type_fk = :structureType
			  AND s.structure = :structure
			  AND component = :component
									    """, nativeQuery = true)
	List<String> findElementByStructureTypeAndStructureAndComponent(@Param("contractId") String contractId,
			@Param("structureType") String structureType, @Param("structure") String structure,
			@Param("component") String component);

	@Query(value = """
						   SELECT
			distinct a.p6_activity_name as activity, MIN(a.p6_activity_id) as P6ActivityIdFk
			FROM
			 p6_activities a
			LEFT JOIN
			 structure s11 ON s11.structure_id = a.structure_id_fk
			WHERE
			 a.p6_activity_id IS NOT NULL
			 AND (a.component_details != 'OBC' OR a.component_details IS NULL)
			 AND s11.structure_type_fk = :structureType
			 AND s11.structure = :structure
			 AND a.component = :component
			 aND a.component_id IN (:componentIds)
			 GROUP BY a.p6_activity_name
             ORDER BY a.p6_activity_name;
						    """, nativeQuery = true)
	List<PmisP6ActivityDTO> findActivityNamesByStructureTypeAndStructureAndComponentAndCompId(
			@Param("structureType") String structureType, @Param("structure") String structure,
			@Param("component") String component, @Param("componentIds") List<String> componentIds);

	@Query(value = """
				select distinct u.user_name AS userName,
			    u.user_id AS userId, d.department_name  from contract c
			left join contract_executive e on e.contract_id_fk=c.contract_id
			left join "user" u on u.user_id=e.executive_user_id_fk
			INNER JOIN department d
			    ON u.department_fk = d.department
			where c.contract_id=:contractId and user_type_fk like '%Officer%' 
			and user_role_name_fk not like '%super%' and user_role_name_fk not like '%hod%'
""", nativeQuery = true)
	List<ExecutiveDTO> getExcecutives(String contractId);
	@Query(value = """
			SELECT
				    CASE
				        WHEN task_code ~ '^[^_]+_[^_]+_[^_]+' THEN
				            split_part(task_code, '_', 1) || '_' ||
				            split_part(task_code, '_', 2) || '_' ||
				            split_part(task_code, '_', 3)
				        ELSE task_code
				    END AS updated_task_code
				FROM activities_view
				WHERE contract_id = :#{#dto.contractId}
				  AND structure_type = :#{#dto.structureType}
				  AND structure = :#{#dto.structure}
				  AND component = :#{#dto.component}
				ORDER BY last_updated_date DESC
				LIMIT 1;
		    """, nativeQuery = true)
		Optional<String> getTaskCodeforSelectedDetails(@Param("dto") TaskCodeRequestDto dto);
	
	
	@Query(value = "SELECT p.p6_activity_id, p.p6_activity_name, p.component, p.component_id " +
	        "FROM p6_activities p " +
	        "WHERE p.p6_activity_id IN (:activityIds)",
	        nativeQuery = true)
	List<Object[]> findQualityTestActivityDetails(
	        @Param("activityIds") List<Long> activityIds);

}
