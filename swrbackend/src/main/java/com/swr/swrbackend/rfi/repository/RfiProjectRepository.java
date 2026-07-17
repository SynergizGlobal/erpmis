package com.swr.swrbackend.rfi.repository;



import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.swr.swrbackend.entity.Project;
import com.swr.swrbackend.rfi.dto.ProjectDTO;

public interface RfiProjectRepository extends JpaRepository<Project, String> {

    @Query(value = "SELECT \n"
            + "    p.project_name,\n"
            + "    p.project_id\n"
            + "FROM \n"
            + "    project p\n"
            + "WHERE \n"
            + "    p.project_id IN (\n"
            + "        SELECT \n"
            + "            c.project_id_fk\n"
            + "        FROM \n"
            + "            contract c\n"
            + "        WHERE \n"
            + "            c.contract_id IN (\n"
            + "                SELECT \n"
            + "                    a.contract_id_fk\n"
            + "                FROM \n"
            + "                    p6_activities a\n"
            + "                LEFT JOIN \n"
            + "                    structure s ON s.structure_id = a.structure_id_fk\n"
            + "                WHERE \n"
            + "                    a.contract_id_fk IS NOT NULL\n"
            + "                GROUP BY \n"
            + "                    a.contract_id_fk\n"
            + "            )\n"
            + "        GROUP BY \n"
            + "            c.project_id_fk\n"
            + "    )\n"
            + "GROUP BY \n"
            + "    p.project_id,\n"
            + "    p.project_name\n"
            + "ORDER BY \n"
            + "    p.project_id ASC",
            nativeQuery = true)

    List<ProjectDTO> findDistinctProjectNames();
    
    

    
    @Query(value = """
			           SELECT DISTINCT
			    TRIM(p.project_name::text) AS projectName,
			    TRIM(p.project_id::text) AS projectId
			FROM contract c
			LEFT JOIN project p
			    ON c.project_id_fk = p.project_id
			LEFT JOIN contractor cr
			    ON c.contractor_id_fk = cr.contractor_id
			LEFT JOIN department d1
			    ON c.contract_department = d1.department
			LEFT JOIN "user" u
			    ON c.hod_user_id_fk = u.user_id
			LEFT JOIN department hoddt
			    ON u.department_fk = hoddt.department
			LEFT JOIN "user" us
			    ON c.dy_hod_user_id_fk = us.user_id
			LEFT JOIN contract_executive ce
			    ON c.contract_id = ce.contract_id_fk
			LEFT JOIN contractexecutives ce1
			    ON ce1.project_id_fk = c.project_id_fk
			LEFT JOIN department dt
			    ON ce.department_id_fk = dt.department
			WHERE c.contract_id IS NOT NULL
			  AND (
			      c.contractor_id_fk = :contractorId
			      OR c.hod_user_id_fk = :userId
			      OR c.dy_hod_user_id_fk = :userId
			      OR c.contract_id IN (
			          SELECT contract_id_fk
			          FROM contract_executive
			          WHERE executive_user_id_fk = :userId
			      )
			      OR c.contract_id IN (
			          SELECT c2.contract_id
			          FROM contractexecutives ce2
			          INNER JOIN project p2
			              ON p2.project_id = ce2.project_id_fk
			          INNER JOIN contract c2
			              ON c2.project_id_fk = p2.project_id
			          WHERE ce2.executive_user_id_fk = :userId
			      ))
            """, nativeQuery = true)
    List<ProjectDTO> findAllowedProjects(
            @Param("userId") String userId,
            @Param("contractorId") String contractorId);
    

}

